import { useQuery } from "@tanstack/react-query";
import { useAccountFind } from "@/api/generated/endpoints";
import type { PhotoDto, SongDto } from "@/api/generated/model";
import { fileUrl } from "@/utils/device";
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

export function usePhotoFile(
  photo: PhotoDto | undefined,
  version: PhotoVersion,
): File {
  // Without a look there is nothing but the clean photo
  const stored =
    version === "view" && photo?.look === "Original" ? "clean" : version;
  return useFile(photo, stored, photo && photoUrl(photo.id, version));
}

export const useSongFile = (song: SongDto | undefined): File =>
  useFile(song, "song", song && songUrl(song.id));
