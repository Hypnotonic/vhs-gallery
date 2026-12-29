import { useState } from "react";
import type { PhotoDto, TapeDto } from "@/api/generated/model";
import { usePhotoFile } from "@/hooks/use-file";
import { notify } from "@/stores/toast";
import { stamp } from "@/utils/format";
import { filmOf } from "@/utils/photos";
import { giveFile, recordScreen } from "@/utils/save-photo";
import { dateOf } from "@/utils/tapes";

interface Props {
  tape: TapeDto;
  photo: PhotoDto;
  number: number;
  clean: boolean;
}

/** Saves what is on the screen: with the look of the tape, or the original. */
export function SaveButton({ tape, photo, number, clean }: Props) {
  const { src } = usePhotoFile(photo, clean ? "original" : "view");
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!src) return;
    setBusy(true);
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error(String(response.status));
      const blob = await response.blob();
      const title = `${tape.name} ${number}`;
      if (clean) await giveFile(blob, title);
      else {
        await giveFile(
          await recordScreen(
            blob,
            stamp(dateOf(photo, tape)),
            filmOf(photo.wear),
          ),
          `${title} VHS`,
        );
      }
    } catch {
      notify("The photo was not saved. Try again.");
    }
    setBusy(false);
  }

  return (
    <button
      type="button"
      className="save"
      disabled={busy || !src}
      onClick={() => void save()}
    >
      {busy ? "Saving…" : clean ? "Save clean photo" : "Save VHS photo"}
    </button>
  );
}
