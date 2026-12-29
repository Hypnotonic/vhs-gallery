import { useQuery } from "@tanstack/react-query";
import { useAccountFind } from "@/api/generated/endpoints";
import type { PhotoDto, SongDto } from "@/api/generated/model";
import { fileUrl } from "@/utils/device";
import { damageOf, drawWorn, USUAL_WEAR } from "@/utils/photos";
import { photoUrl, songUrl, type PhotoVersion } from "@/utils/tapes";

interface File {
  src?: string;
  /** It is kept on another device, or the browser was cleared. */
  missing: boolean;
}

/** The address of a file, wherever its owner keeps it. */
function useFile(
  item: { id: string; local: boolean } | undefined,
  version: string,
  onServer: string | undefined,
): File {
  const local = !!item?.local;
  const { data: account } = useAccountFind({ query: { enabled: local } });
  const { data } = useQuery({
    queryKey: ["device", account?.id, item?.id, version],
    queryFn: () => fileUrl(account?.id ?? "", item?.id ?? "", version),
    enabled: local && !!account,
    // The address works until the page is closed, and costs next to nothing
    staleTime: Infinity,
    gcTime: Infinity,
    networkMode: "always",
  });
  if (!local) return { src: onServer, missing: false };
  return { src: data ?? undefined, missing: data === null };
}

const NOTHING = {
  look: "Original",
  wear: USUAL_WEAR,
  recordedWear: USUAL_WEAR,
} as const;

export function usePhotoFile(
  photo: PhotoDto | undefined,
  version: PhotoVersion,
): File {
  const { look, wear, recordedWear } = photo ?? NOTHING;
  const damage = damageOf(look, wear);
  // Turned on the television since it was recorded: drawn from the clean photo
  const turned = damage !== damageOf(look, recordedWear);
  const drawn = version === "view" && turned && damage > 0;
  const stored = version === "view" && (turned || !damage) ? "clean" : version;
  const file = useFile(photo, stored, photo && photoUrl(photo.id, stored));
  const { data, isError } = useQuery({
    queryKey: ["worn", photo?.id, look, wear, file.src],
    queryFn: () => drawWorn(file.src ?? "", look, wear),
    enabled: drawn && !!file.src,
    staleTime: Infinity,
    gcTime: Infinity,
    networkMode: "always",
  });
  return drawn && !file.missing && !isError
    ? { src: data, missing: false }
    : file;
}

export const useSongFile = (song: SongDto | undefined): File =>
  useFile(song, "song", song && songUrl(song.id));
