import { useEffect, useRef, useState } from "react";
import { explain } from "@/api/fetcher";
import type { Look, TapeDto, UploadPhotoDto } from "@/api/generated/model";
import { Dialog } from "@/components/ui/dialog";
import { Choice } from "@/components/ui/field";
import { Strip } from "@/components/ui/strip";
import { Wear } from "@/components/ui/wear";
import { WornPhoto } from "@/components/ui/worn-photo";
import { counter, plural } from "@/utils/format";
import { filmOf, stylePhoto, type NewPhoto } from "@/utils/photos";
import { LOOKS } from "@/utils/tapes";

interface Props {
  tape: TapeDto;
  photos: NewPhoto[];
  /** About the files that were skipped. */
  problem: string;
  send: (data: UploadPhotoDto) => Promise<void>;
  onDone: (result: { sent: number; problem: string }) => void;
  onClose: () => void;
}

/** Picks a look for new photos and records them onto the tape one by one. */
export function UploadDialog({
  tape,
  photos: initial,
  problem,
  send,
  onDone,
  onClose,
}: Props) {
  const [photos, setPhotos] = useState(initial);
  const [at, setAt] = useState(0);
  const [same, setSame] = useState(true);
  const [done, setDone] = useState<number>();
  const stopped = useRef(false);
  const stopButton = useRef<HTMLButtonElement>(null);
  const running = done !== undefined;
  const current = photos[at];

  // Closed from outside, for example by the Back button of the browser
  useEffect(() => {
    stopped.current = false;
    return () => {
      stopped.current = true;
    };
  }, []);
  useEffect(() => {
    if (running) stopButton.current?.focus();
  }, [running]);

  const change = (
    next: Partial<Pick<NewPhoto, "look" | "wear">>,
    everywhere = same,
  ) =>
    setPhotos(
      photos.map((photo, index) =>
        everywhere || index === at ? { ...photo, ...next } : photo,
      ),
    );

  async function record() {
    let sent = 0;
    let failure = "";
    setDone(0);
    for (const [index, photo] of photos.entries()) {
      if (stopped.current) break;
      setAt(index);
      const { look, wear } = photo;
      try {
        const styled = await stylePhoto(photo);
        await send({ original: photo.file, styled, look, wear });
        setDone(++sent);
      } catch (error) {
        const rest = sent
          ? ` ${plural(sent, "photo")} recorded before it.`
          : "";
        failure = `Stopped at ${photo.file.name}: ${explain(error)}${rest}`;
        break;
      }
    }
    onDone({ sent, problem: failure });
  }
  const stop = () => {
    stopped.current = true;
  };

  return (
    <Dialog
      labelledBy="upload-title"
      onClose={onClose}
      onInterrupt={running ? stop : undefined}
    >
      <div className="screen" style={{ "--film": filmOf(current.wear) }}>
        <WornPhoto
          source={current.file}
          look={current.look}
          wear={current.wear}
          role="img"
          aria-label={`Photo ${at + 1} with the look: ${LOOKS[current.look]}`}
        />
        <div className="osd top">
          <span>{running ? "REC ●" : "STANDBY"}</span>
          <span>{counter(at, photos.length)}</span>
        </div>
      </div>
      <Wear
        value={current.wear}
        disabled={running}
        onChange={(wear) => change({ wear })}
      />
      <Strip
        label="Photos to record"
        current={at}
        onPick={(index) => !running && setAt(index)}
        photos={photos.map((photo, index) => ({
          id: String(index),
          picture: <img src={photo.thumb} alt="" />,
        }))}
      />
      <div className="body">
        <h2 id="upload-title">Record onto “{tape.name}”</h2>
        {running ? (
          <div>
            <p role="status">
              Recording {at + 1} of {photos.length}
            </p>
            <div className="bar">
              <i
                style={{ width: `${((done + 0.5) / photos.length) * 100}%` }}
              />
            </div>
            <button
              className="cancel"
              type="button"
              ref={stopButton}
              onClick={stop}
            >
              Stop recording
            </button>
          </div>
        ) : (
          <div>
            {problem && (
              <p className="problem" role="alert">
                {problem}
              </p>
            )}
            <Choice
              legend="Look of the tape"
              name="look"
              options={Object.entries(LOOKS).map(([value, text]) => ({
                value: value as Look,
                text,
              }))}
              value={current.look}
              onChange={(look) => change({ look })}
            />
            {photos.length > 1 && (
              <label className="tick">
                <input
                  type="checkbox"
                  checked={same}
                  onChange={(event) => {
                    setSame(event.target.checked);
                    const { look, wear } = current;
                    if (event.target.checked) change({ look, wear }, true);
                  }}
                />{" "}
                Same look for all photos
              </label>
            )}
            <div className="actions">
              <button className="btn" type="button" onClick={record}>
                Record {plural(photos.length, "photo")}
              </button>
              <button className="cancel" type="button" onClick={onClose}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
