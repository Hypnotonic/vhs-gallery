import type { TapeDto } from "@/api/generated/model";

interface Props {
  index: number;
  others: TapeDto[];
  onCover: () => void;
  onMove: (to: TapeDto) => void;
  onDelete: () => void;
}

/** What can be done with the photo on the television. */
export function PhotoActions(props: Props) {
  const { index, others } = props;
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
      <button type="button" onClick={props.onDelete}>
        Delete photo
      </button>
    </>
  );
}
