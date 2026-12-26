import type { ComponentProps } from "react";
import type { PhotoDto } from "@/api/generated/model";
import { usePhotoFile } from "@/hooks/use-file";
import type { PhotoVersion } from "@/utils/tapes";

interface Props extends Omit<ComponentProps<"img">, "src"> {
  photo: PhotoDto;
  version: PhotoVersion;
  alt: string;
}

/** A photo of a tape, from the server or from this device. */
export function Shot({ photo, version, alt, ...img }: Props) {
  const { src, missing } = usePhotoFile(photo, version);
  if (missing) {
    return (
      <span className="elsewhere" role="img" aria-label={`${alt} (not here)`}>
        {version === "thumb" ? "?" : "ON ANOTHER DEVICE"}
      </span>
    );
  }
  return <img {...img} src={src} alt={alt} />;
}
