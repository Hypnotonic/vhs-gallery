"use client";

import {
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import type { PhotoDto, TapeDto } from "@/api/generated/model";
import { Film } from "@/components/layout/film";
import { SeekBar } from "@/components/ui/seek-bar";
import { Shot } from "@/components/ui/shot";
import { Strip } from "@/components/ui/strip";
import { Toast } from "@/components/ui/toast";
import {
  currentSong,
  nextSong,
  pauseMusic,
  playMusic,
  putIn,
  seek,
  usePlayer,
  useSongTime,
} from "@/stores/player";
import { Wear } from "@/components/ui/wear";
import { WornPhoto } from "@/components/ui/worn-photo";
import { useViewerPrefs } from "@/stores/viewer";
import { counter, stamp } from "@/utils/format";
import { usePhotoFile } from "@/hooks/use-file";
import { filmOf } from "@/utils/photos";
import { dateOf } from "@/utils/tapes";
import { DateDialog } from "./date-dialog";
import { SaveButton } from "./save-button";
import { SoundPanel } from "./sound-panel";
import { travel } from "./travel";
import { useHiss } from "./use-hiss";
import { useKnob } from "./use-knob";

export interface Slide {
  photo: PhotoDto;
  tape: TapeDto;
}
export interface ViewerHandle {
  /** Puts the television away; done when it is closed. */
  close: () => Promise<void>;
}

interface Props {
  slides: Slide[];
  index: number;
  onIndex: (index: number) => void;
  onClose: () => void;
  /** The small screen it grows out of. */
  origin: () => HTMLElement | null;
  /** What can be done with the photo. The music goes on after closing. */
  children?: ReactNode;
  ref?: Ref<ViewerHandle>;
}

const SLIDE_MS = 4000;

/** The big television. It is on while it is rendered. */
export function Viewer({
  slides,
  index,
  onIndex,
  onClose,
  origin,
  children,
  ref,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const tv = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLDivElement>(null);
  const firstKey = useRef<HTMLButtonElement>(null);
  const eject = useRef<HTMLButtonElement>(null);
  const closing = useRef<Promise<void>>(null);
  const touchX = useRef<number>(null);

  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);
  const [tall, setTall] = useState(false);
  const [moved, setMoved] = useState(false);
  const [loaded, setLoaded] = useState("");
  /** The photo whose date is being changed. */
  const [dating, setDating] = useState<Slide>();
  const clean = useViewerPrefs((state) => state.clean);
  const { music, hiss, volume } = useViewerPrefs();
  const player = usePlayer();
  const time = useSongTime();
  useHiss(playing && hiss, volume / 100);

  const count = slides.length;
  const at = Math.min(index, count - 1);
  const slide = slides.at(at);
  const song = currentSong(player);
  const songs = player.order.length;
  const version = clean ? "clean" : "view";
  const { src, missing } = usePhotoFile(slide?.photo, version);
  const { src: cleanSrc } = usePhotoFile(slide?.photo, "clean");
  const { wear, turn, turned } = useKnob(slide?.photo);
  // Until the photo itself is drawn with the new wear
  const live =
    !clean &&
    turned?.id === slide?.photo.id &&
    (wear !== slide?.photo.wear || loaded !== src);
  const following = slides.at((at + 1) % (count || 1));
  const { src: nextSrc } = usePhotoFile(following?.photo, version);

  /*
   * Pause stops the whole tape. Hold keeps one photo on the screen while the
   * sound goes on, so it is offered only when there is something to hear.
   */
  const canHold = playing && count > 1 && (held || hiss || (music && !!song));

  function show(to: number) {
    setMoved(true);
    onIndex(to);
  }
  function step(by: number) {
    if (count > 1) show((at + by + count) % count);
  }
  function hold() {
    if (canHold) setHeld(!held);
  }

  function animate(back: boolean) {
    if (!tv.current || !screen.current || !dark.current || !under.current) {
      return Promise.resolve();
    }
    const faded = [dark.current, under.current];
    return travel(
      { tv: tv.current, screen: screen.current, faded },
      origin(),
      back,
    );
  }
  function close() {
    closing.current ??= (async () => {
      setPlaying(false);
      await animate(true);
      dialog.current?.close();
    })();
    return closing.current;
  }
  useImperativeHandle(ref, () => ({ close }));

  const open = useEffectEvent(() => {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    (count > 1 ? firstKey : eject).current?.focus({ preventScroll: true });
    void animate(false);
  });
  useLayoutEffect(() => {
    const node = dialog.current;
    let gone = false;
    // The photo is usually loaded already; a slow one does not hold the rest
    const photo = screen.current?.querySelector("img");
    const late = new Promise((resolve) => setTimeout(resolve, 400));
    void Promise.race([photo?.decode().catch(() => {}), late]).then(() => {
      if (!gone) open();
    });
    return () => {
      gone = true;
      node?.close();
    };
  }, []);

  // Every tape brings its own music; another one stops
  const tapeId = slide?.tape.id;
  const changeTape = useEffectEvent(() => {
    if (!slide) return;
    putIn(slide.tape);
    if (playing) playMusic();
  });
  useEffect(() => changeTape(), [tapeId]);

  const advance = useEffectEvent(() => step(1));
  const ready = missing || loaded === src;
  useEffect(() => {
    if (!playing || held || !ready) return;
    const timer = setTimeout(advance, SLIDE_MS);
    return () => clearTimeout(timer);
  }, [playing, held, ready, at, turned]);

  useEffect(() => {
    if (playing && nextSrc) new Image().src = nextSrc;
  }, [playing, nextSrc]);

  // The page behind stays where it is
  useEffect(() => {
    const node = dialog.current;
    const keep = (event: WheelEvent) => {
      const inStrip =
        event.target instanceof Element && event.target.closest(".strip");
      if (node && !inStrip && node.scrollHeight <= node.clientHeight) {
        event.preventDefault();
      }
    };
    node?.addEventListener("wheel", keep, { passive: false });
    return () => node?.removeEventListener("wheel", keep);
  }, []);

  if (!slide) return null;
  const { tape } = slide;

  return (
    <dialog
      ref={dialog}
      className={clean ? "viewer clean" : "viewer"}
      style={{ "--film": filmOf(wear) }}
      aria-label={tape.name}
      onCancel={(event) => {
        event.preventDefault();
        void close();
      }}
      onClose={() => {
        if (!dialog.current?.open) onClose();
      }}
      onKeyDown={(event) => {
        const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        const inControl =
          event.target instanceof Element &&
          event.target.matches("select, input");
        if (!by || inControl) return;
        event.preventDefault();
        step(by);
      }}
    >
      <div className="dark" ref={dark} />
      <div
        className="stage"
        onClick={(event) => {
          if (event.target === event.currentTarget) void close();
        }}
      >
        <div className={tall ? "tv tall" : "tv"} ref={tv}>
          <div
            className={canHold ? "screen holdable" : "screen"}
            ref={screen}
            // The photo itself works as the Hold button too
            onClick={(event) => {
              const target = event.target as Element;
              if (!target.closest("button")) hold();
            }}
            onTouchStart={({ touches }) => {
              touchX.current = touches.length === 1 ? touches[0].clientX : null;
            }}
            onTouchEnd={({ changedTouches }) => {
              if (touchX.current === null) return;
              const distance = changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(distance) > 45) step(distance < 0 ? 1 : -1);
            }}
          >
            <Shot
              photo={slide.photo}
              version={version}
              alt={`${tape.name}, photo ${at + 1} of ${count}`}
              onLoad={({ currentTarget: image }) => {
                setTall(image.naturalHeight > image.naturalWidth);
                setLoaded(src ?? "");
              }}
              onError={() => setLoaded(src ?? "")}
            />
            {live && (
              <WornPhoto
                source={cleanSrc}
                look={slide.photo.look}
                wear={wear}
                aria-hidden="true"
              />
            )}
            {/* A new key replays the static */}
            <div key={at} className={moved ? "fuzz soft" : "fuzz"} />
            <div className="osd top">
              <span>{!playing ? "PAUSE ❚❚" : held ? "HOLD ❚❚" : "PLAY ►"}</span>
              <span>{counter(at, count)}</span>
            </div>
            <div className="osd bottom">
              <span>{stamp(dateOf(slide.photo, tape))}</span>
              <div className="pills">
                {canHold && (
                  <button
                    className="enlarge"
                    type="button"
                    aria-pressed={held}
                    onClick={hold}
                  >
                    {held ? "Resume photos" : "Hold photo"}
                  </button>
                )}
                <button
                  className="enlarge"
                  type="button"
                  onClick={() => useViewerPrefs.setState({ clean: !clean })}
                >
                  {clean ? "VHS look" : "Clean photo"}
                </button>
              </div>
            </div>
          </div>
          <Wear
            value={clean ? 0 : wear}
            onChange={(next) => {
              if (clean) useViewerPrefs.setState({ clean: false });
              turn(next);
            }}
          />
          <div className="keys">
            <div className="cap">
              <h2>{tape.name}</h2>
              {song && music && (
                <div className="tv-music">
                  <button
                    type="button"
                    className="song-now"
                    disabled={songs < 2}
                    onClick={nextSong}
                    aria-label={
                      songs > 1
                        ? `Now ${song.name}, ${player.turn + 1} of ${songs}. Next song`
                        : `Music: ${song.name}`
                    }
                  >
                    <span>♪ {song.name}</span>
                    <span>{songs > 1 && `${player.turn + 1}/${songs} ►►`}</span>
                  </button>
                  <SeekBar time={time} duration={song.duration} onSeek={seek} />
                </div>
              )}
            </div>
            {count > 1 && (
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() => step(-1)}
              >
                ◄◄ Back
              </button>
            )}
            {(count > 1 || song) && (
              <button
                type="button"
                onClick={() => {
                  if (playing) pauseMusic();
                  else playMusic();
                  setPlaying(!playing);
                  setHeld(false);
                }}
              >
                {playing ? "Pause" : "Play"}
              </button>
            )}
            {count > 1 && (
              <button
                type="button"
                ref={firstKey}
                aria-label="Next photo"
                onClick={() => step(1)}
              >
                Next ►►
              </button>
            )}
            <button
              type="button"
              className="eject"
              ref={eject}
              aria-label="Eject: back to the page"
              onClick={() => void close()}
            >
              Eject
            </button>
          </div>
        </div>
        <div className="under" ref={under}>
          <SoundPanel hasMusic={!!song} />
          <Strip
            label="Photos"
            current={at}
            onPick={show}
            photos={slides.map(({ photo }) => ({
              id: photo.id,
              picture: (
                <Shot photo={photo} version="thumb" alt="" loading="lazy" />
              ),
            }))}
          />
          <div className="acts">
            <SaveButton
              key={`${slide.photo.id} ${version}`}
              tape={tape}
              number={at + 1}
              photo={slide.photo}
              clean={clean}
            />
            <button
              type="button"
              onClick={() => {
                // The photo must not change meanwhile
                if (playing) pauseMusic();
                setPlaying(false);
                setHeld(false);
                setDating(slide);
              }}
            >
              Change date
            </button>
            {children}
          </div>
        </div>
      </div>
      <Film />
      <Toast />
      {dating && (
        <DateDialog {...dating} onClose={() => setDating(undefined)} />
      )}
    </dialog>
  );
}
