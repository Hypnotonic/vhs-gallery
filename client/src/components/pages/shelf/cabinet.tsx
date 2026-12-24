import type { Ref } from "react";
import type { TapeDto } from "@/api/generated/model";
import { plural, yearOf } from "@/utils/format";
import { hasSleeve } from "@/utils/tapes";
import { useFileDrop } from "./use-file-drop";

interface SpineProps {
  tape: TapeDto;
  selected: boolean;
  /** Has just been put on the shelf. */
  fresh: boolean;
  onSelect: () => void;
  onFiles: (files: File[]) => void;
}

function Spine({ tape, selected, fresh, onSelect, onFiles }: SpineProps) {
  const drop = useFileDrop(onFiles);
  const hasMusic = tape.songs.length > 0;
  const classes = [
    "spine",
    hasSleeve(tape) && "sleeve",
    fresh && "fresh",
    drop.over && "drop",
  ];
  return (
    <button
      type="button"
      className={classes.filter(Boolean).join(" ")}
      style={{ "--c": tape.color }}
      title={tape.name}
      data-tape={tape.id}
      aria-pressed={selected}
      aria-label={`${tape.name}. ${tape.genre}, ${yearOf(tape.date)}, ${plural(tape.photos.length, "photo")}${hasMusic ? ", with music" : ""}`}
      onClick={onSelect}
      {...drop.handlers}
    >
      <span className="label">
        <b className={tape.name.length > 14 ? "long" : undefined}>
          {tape.name}
        </b>
        {hasMusic && <i className="note">♪</i>}
        <small>{yearOf(tape.date)}</small>
      </span>
    </button>
  );
}

interface Props {
  /** Nothing yet while they are on the way. */
  tapes?: TapeDto[];
  selectedId?: string;
  freshId?: string;
  /** Shown when there are tapes, but none to see. */
  empty?: string;
  onSelect: (tape: TapeDto) => void;
  onFiles: (tape: TapeDto, files: File[]) => void;
  onNew: () => void;
  ref: Ref<HTMLUListElement>;
}

export function Cabinet({
  tapes,
  selectedId,
  freshId,
  empty,
  onSelect,
  onFiles,
  onNew,
  ref,
}: Props) {
  return (
    <div className="cabinet">
      <ul className="spines" aria-label="Tapes" ref={ref}>
        {!tapes &&
          Array.from({ length: 9 }, (_, index) => (
            <li key={index}>
              <span className="spine ghost" />
            </li>
          ))}
        {tapes?.map((tape) => (
          <li key={tape.id}>
            <Spine
              tape={tape}
              selected={tape.id === selectedId}
              fresh={tape.id === freshId}
              onSelect={() => onSelect(tape)}
              onFiles={(files) => onFiles(tape, files)}
            />
          </li>
        ))}
        {tapes && (
          <li>
            <button type="button" className="spine blank" onClick={onNew}>
              <i aria-hidden="true">+</i>
              <b>New tape</b>
            </button>
          </li>
        )}
        {empty && <li className="no-match">{empty}</li>}
      </ul>
    </div>
  );
}
