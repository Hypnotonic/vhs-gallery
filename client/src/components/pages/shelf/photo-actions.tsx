import type { PhotoDto, TapeDto } from "@/api/generated/model";
import { useViewerPrefs } from "@/stores/viewer";
import { photoUrl } from "@/utils/tapes";

interface Props {
  tape: TapeDto;
  photo: PhotoDto;
  index: number;
  others: TapeDto[];
  onCover: () => void;
  onMove: (to: TapeDto) => void;
  onDelete: () => void;
}

/** What can be done with the photo on the television. */
export function PhotoActions(props: Props) {
  const { tape, photo, index, others } = props;
  const clean = useViewerPrefs((state) => state.clean);
  // What is on the screen is what is saved; without a look, the original file
  const original = clean || photo.look === "Original";
  return (
    <>
      <button type="button" disabled={index === 0} onClick={props.onCover}>
        {index ? "Make cover" : "This is the cover"}
      </button>
      <select
        aria-label="Move photo to another tape"
        value=""
        disabled={!others.length}
        onChange={(event) => {
          const to = others.find((item) => item.id === event.target.value);
          if (to) props.onMove(to);
        }}
      >
        <option value="">Move to…</option>
        {others.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <a
        href={photoUrl(photo.id, original ? "original" : "view")}
        // The extension comes from the type of the file
        download={`${tape.name} ${index + 1}`}
      >
        Save a copy
      </a>
      <button type="button" onClick={props.onDelete}>
        Delete photo
      </button>
    </>
  );
}
