import type { ReactNode, Ref } from "react";
import type { TapeDto } from "@/api/generated/model";
import { TapePlayer } from "@/components/sections/tape-player";
import { Shot } from "@/components/ui/shot";
import { Strip } from "@/components/ui/strip";
import { counter, plural, stamp } from "@/utils/format";
import { filmOf, USUAL_WEAR } from "@/utils/photos";
import { dateOf } from "@/utils/tapes";
import { useFileDrop } from "./use-file-drop";

interface Props {
  /** Nothing when the shelf is empty. */
  tape?: TapeDto;
  loading: boolean;
  shot: number;
  onShot: (index: number) => void;
  /** Grows when a tape is picked: the screen loses the signal for a moment. */
  picks: number;
  problem?: string;
  /** Photos are being opened. */
  reading: boolean;
  onWatch: () => void;
  onNew: () => void;
  onAddPhotos: () => void;
  onAddMusic: () => void;
  onEditMusic: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onFiles: (files: File[]) => void;
  ref: Ref<HTMLElement>;
  screenRef: Ref<HTMLButtonElement>;
}

/** The tape in your hands: its photos, its label and what to do with it. */
export function Hand({ ref, screenRef, ...props }: Props) {
  const { tape, loading, shot, problem } = props;
  const drop = useFileDrop((files) => tape && props.onFiles(files));
  const count = tape?.photos.length ?? 0;
  const noSignal = loading ? "LOADING" : tape ? "BLANK TAPE" : "NO TAPE";

  let about: ReactNode;
  if (!tape) {
    about =
      "Start with one tape: a trip, a birthday, or that folder you keep meaning to sort.";
  } else if (count) {
    about = `${tape.genre}, ${plural(count, "photo")}`;
  } else {
    about = `${tape.genre}. Nothing recorded yet. Add photos from this device.`;
  }

  return (
    <section
      className={drop.over && tape ? "hand drop" : "hand"}
      aria-label="Selected tape"
      ref={ref}
      {...drop.handlers}
    >
      <button
        className="screen"
        style={{ "--film": filmOf(tape?.photos[shot]?.wear ?? USUAL_WEAR) }}
        type="button"
        ref={screenRef}
        disabled={!count}
        aria-label={count ? `Enlarge photo ${shot + 1} of ${count}` : noSignal}
        onClick={props.onWatch}
      >
        {tape && count > 0 ? (
          <Shot
            photo={tape.photos[shot]}
            version="view"
            alt={`${tape.name}, photo ${shot + 1} of ${count}`}
          />
        ) : (
          <span className="nosignal">{noSignal}</span>
        )}
        {/* A new key replays the static */}
        <span key={props.picks} className={props.picks ? "fuzz on" : "fuzz"} />
        <span className="osd top">
          <span>{loading ? "" : count ? "PAUSE ❚❚" : "STOP ■"}</span>
          <span>{count > 0 && counter(shot, count)}</span>
        </span>
        <span className="osd bottom">
          <span>
            {tape && stamp(count ? dateOf(tape.photos[shot], tape) : tape.date)}
          </span>
          {count > 0 && <span className="enlarge">Enlarge</span>}
        </span>
      </button>
      {tape && count > 0 && (
        <Strip
          key={tape.id}
          label="Photos on this tape"
          current={shot}
          onPick={props.onShot}
          photos={tape.photos.map((photo) => ({
            id: photo.id,
            picture: (
              <Shot photo={photo} version="thumb" alt="" loading="lazy" />
            ),
          }))}
        />
      )}
      <div className="info">
        <h2>{tape ? tape.name : "Nothing on the shelf yet."}</h2>
        <p>{about}</p>
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        {/* One red button at a time */}
        {count > 0 && (
          <button className="btn" type="button" onClick={props.onWatch}>
            Watch on the TV
          </button>
        )}
        <button
          className={count ? "btn second" : "btn"}
          type="button"
          disabled={props.reading}
          onClick={tape ? props.onAddPhotos : props.onNew}
        >
          {props.reading
            ? "Opening the photos…"
            : tape
              ? "Add photos"
              : "Label your first tape"}
        </button>
        {tape && (
          <>
            <div className="track-row">
              {tape.songs.length > 0 && <TapePlayer tape={tape} />}
              <button
                className="cancel"
                type="button"
                onClick={
                  tape.songs.length ? props.onEditMusic : props.onAddMusic
                }
              >
                {tape.songs.length ? "Edit playlist" : "Add music"}
              </button>
            </div>
            <div className="minor">
              <button type="button" onClick={props.onEdit}>
                Edit label
              </button>
              <button type="button" onClick={props.onRemove}>
                Delete tape
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
