"use client";

import Link from "next/link";
import {
  memo,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import type { TapeDto } from "@/api/generated/model";
import { TapePlayer } from "@/components/sections/tape-player";
import { Shot } from "@/components/ui/shot";
import { Viewer, type ViewerHandle } from "@/components/sections/viewer";
import { useOnHide } from "@/hooks/use-on-hide";
import { useTv } from "@/hooks/use-tv";
import { useTapes } from "@/hooks/use-tapes";
import { pauseMusic, playMusic, putIn, usePlayer } from "@/stores/player";
import { useViewerPrefs } from "@/stores/viewer";
import { apart, plural, stamp, yearOf } from "@/utils/format";
import { dateOf } from "@/utils/tapes";

export default function Timeline() {
  const { tapes } = useTapes();
  const rolls = useMemo(
    () =>
      tapes
        ?.filter((tape) => tape.photos.length)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [tapes],
  );

  if (!rolls) {
    return (
      <main className="timeline">
        <div className="glow" />
        <Heading text="Rewinding…" />
      </main>
    );
  }
  if (!rolls.length) {
    return (
      <main className="timeline">
        <div className="glow" />
        <Heading text="No photos yet" />
        <div className="wrap nothing">
          <h2>Nothing to rewind yet.</h2>
          <p>
            Once a tape has photos, they line up here from the oldest to the
            newest.
          </p>
          <Link className="btn" href="/shelf">
            Go to the shelf
          </Link>
        </div>
      </main>
    );
  }
  return <Transport rolls={rolls} />;
}

function Heading({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="wrap heading">
      <div className="title">
        <h1>Timeline</h1>
        <p className="count">{text}</p>
      </div>
      {children}
    </div>
  );
}

/** Pixels in a millisecond while the tape plays. */
const SPEED = 0.11;
/** The distance between two years under the slider, so that they do not touch. */
const YEAR_WIDTH = 42;

/** All tapes in one: it is wound by scrolling, the slider or the keys. */
function Transport({ rolls }: { rolls: TapeDto[] }) {
  const slides = useMemo(
    () =>
      rolls.flatMap((tape) => tape.photos.map((photo) => ({ photo, tape }))),
    [rolls],
  );
  /** The number of the first photo of each tape. */
  const starts = useMemo(() => {
    const list: number[] = [];
    let total = 0;
    for (const tape of rolls) {
      list.push(total);
      total += tape.photos.length;
    }
    return list;
  }, [rolls]);

  const [picked, setPicked] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [years, setYears] = useState<
    { year: string; index: number; at: number }[]
  >([]);

  const viewer = useRef<ViewerHandle>(null);
  const track = useRef<HTMLDivElement>(null);
  const seek = useRef<HTMLInputElement>(null);
  const scale = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  /** Where each photo is on the track, measured once per layout. */
  const places = useRef<{ from: number; to: number }[]>([]);

  const shot = Math.min(picked, slides.length - 1);
  const { photo, tape } = slides[shot];
  const date = stamp(dateOf(photo, tape));
  /** There is nothing to wind with one photo. */
  const single = slides.length === 1;
  const tv = useTv({
    path: "/timeline",
    ready: true,
    photoId: photo.id,
    viewer,
    onAsked(photoId) {
      const index = slides.findIndex(({ photo }) => photo.id === photoId);
      if (index >= 0) setPicked(index);
      return index >= 0;
    },
  });

  const length = () =>
    track.current
      ? Math.max(1, track.current.scrollWidth - track.current.clientWidth)
      : 1;
  const frame = (index: number) =>
    track.current?.querySelector<HTMLElement>(`[data-index="${index}"]`) ??
    null;
  /** The scroll position that puts a photo under the head. */
  function centre(index: number) {
    const place = places.current[index];
    if (!place || !track.current) return 0;
    return (place.from + place.to) / 2 - track.current.clientWidth / 2;
  }
  function wind(to: number, jump = false) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.current?.scrollTo({
      left: to,
      behavior: jump || calm ? "auto" : "smooth",
    });
  }

  const follow = useEffectEvent(() => {
    const node = track.current;
    if (!node) return;
    const part = Math.min(1, Math.max(0, node.scrollLeft / length()));
    if (seek.current) seek.current.value = String(part * 1000);
    // The area of the tape is what moves between the reels, so the radius
    // goes with the square root
    const turn = `${node.scrollLeft * -0.35}deg`;
    for (const [spool, share] of [
      [left.current, 1 - part],
      [right.current, part],
    ] as const) {
      spool?.style.setProperty("--fill", String(38 + 58 * Math.sqrt(share)));
      spool?.style.setProperty("--turn", turn);
    }
    if (tv.watching) return;
    const head = node.scrollLeft + node.clientWidth / 2;
    let best = 0;
    let nearest = Infinity;
    places.current.forEach(({ from, to }, index) => {
      const distance = Math.max(from - head, head - to, 0);
      if (distance < nearest) {
        nearest = distance;
        best = index;
      }
    });
    if (best !== shot) setPicked(best);
  });

  const measure = useEffectEvent(() => {
    const node = track.current;
    if (!node) return;
    const origin = node.getBoundingClientRect().left - node.scrollLeft;
    places.current = [...node.querySelectorAll(".frame")].map((item) => {
      const box = item.getBoundingClientRect();
      return { from: box.left - origin, to: box.right - origin };
    });
    const width = scale.current?.clientWidth ?? 0;
    const marks: typeof years = [];
    let last = -Infinity;
    rolls.forEach(({ date }, roll) => {
      const year = yearOf(date);
      if (roll && year === yearOf(rolls[roll - 1].date)) return;
      const index = starts[roll];
      const at = Math.min(1, Math.max(0, centre(index) / length()));
      if ((at - last) * width < YEAR_WIDTH) return;
      last = at;
      marks.push({ year, index, at });
    });
    setYears(marks);
    // After a new layout or a return to the page the same photo stays in view
    if (shot) wind(centre(shot), true);
    follow();
  });
  useEffect(() => {
    measure();
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    void document.fonts.ready.then(onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [slides]);

  useOnHide(() => setRolling(false));

  useEffect(() => {
    const node = track.current;
    const onScroll = () => follow();
    node?.addEventListener("scroll", onScroll, { passive: true });
    return () => node?.removeEventListener("scroll", onScroll);
  }, []);

  // Plays: the tape moves at an even speed
  useEffect(() => {
    const node = track.current;
    if (!rolling || !node) return;
    const end = node.scrollWidth - node.clientWidth;
    let spot = node.scrollLeft >= end - 2 ? 0 : node.scrollLeft;
    let before = performance.now();
    let request = requestAnimationFrame(function roll(now) {
      spot += Math.min(60, now - before) * SPEED;
      before = now;
      node.scrollLeft = spot;
      if (spot >= end) setRolling(false);
      else request = requestAnimationFrame(roll);
    });
    return () => cancelAnimationFrame(request);
  }, [rolling]);

  // Winding starts the music of the first tape that has some; after that it
  // plays on, whatever tape is under the head
  const startMusic = useEffectEvent(() => {
    if (usePlayer.getState().started || !tape.songs.length) return;
    putIn(tape);
    playMusic();
  });
  useEffect(() => {
    if (rolling) startMusic();
  }, [rolling, tape.id]);

  // A mouse wheel winds the tape; at either end the page scrolls as usual
  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      setRolling(false);
      const { deltaX, deltaY, deltaMode } = event;
      if (Math.abs(deltaX) >= Math.abs(deltaY)) return;
      const end = node.scrollWidth - node.clientWidth;
      if (deltaY < 0 ? node.scrollLeft <= 0 : node.scrollLeft >= end - 1) {
        return;
      }
      event.preventDefault();
      node.scrollLeft += deltaY * (deltaMode ? 30 : 1);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  /** To the next photo; two that stand one above the other are one step. */
  function windBy(by: number) {
    const here = centre(shot);
    let to = shot + by;
    while (slides[to] && Math.abs(centre(to) - here) < 2) to += by;
    if (slides[to]) wind(centre(to));
  }
  /** From tape to tape, or from photo to photo when there is only one. */
  function jump(by: number) {
    setRolling(false);
    if (rolls.length === 1) {
      windBy(by);
      return;
    }
    const roll = rolls.indexOf(tape) + by;
    wind(centre(starts[Math.min(rolls.length - 1, Math.max(0, roll))]));
  }
  function watch(index: number) {
    setRolling(false);
    // The rest of a smooth scroll must not pick another photo
    if (track.current) wind(track.current.scrollLeft, true);
    setPicked(index);
    tv.watch(slides[index].photo.id);
  }
  /** The number of the photo an event has happened on. */
  function indexOf(event: SyntheticEvent) {
    const { target } = event;
    const button = target instanceof Element && target.closest(".frame");
    return button ? Number(button.getAttribute("data-index")) : undefined;
  }

  // What plays, or the music of the tape under the head
  const loadedTape = usePlayer(({ started, tapeId }) =>
    started ? rolls.find((item) => item.id === tapeId) : undefined,
  );
  const sounding = loadedTape ?? (tape.songs.length ? tape : undefined);
  const hasMusic = rolls.some((item) => item.songs.length);

  const firstYear = yearOf(rolls[0].date);
  const lastYear = yearOf(rolls[rolls.length - 1].date);

  return (
    <main className="timeline" style={{ "--glow": tape.color }}>
      <div className="glow" />
      <Heading
        text={`${plural(slides.length, "photo")}, ${firstYear === lastYear ? firstYear : `${firstYear} to ${lastYear}`}`}
      >
        {hasMusic && (
          // The place is kept, so that nothing jumps between the tapes
          <div className="tape-music">
            {sounding && (
              <>
                <TapePlayer tape={sounding} />
                {tape !== sounding && tape.songs.length > 0 && (
                  <button
                    className="switch-tape"
                    type="button"
                    onClick={() => {
                      putIn(tape);
                      useViewerPrefs.setState({ music: true });
                      playMusic();
                    }}
                  >
                    Play the music of “{tape.name}”
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </Heading>
      <div>
        <div className="reel-view">
          <div
            className="track"
            ref={track}
            tabIndex={0}
            role="group"
            aria-label="All photos, oldest first"
            onClick={(event) => {
              const index = indexOf(event);
              if (index !== undefined) watch(index);
            }}
            onFocus={(event) => {
              const index = indexOf(event);
              const byKeys = event.target.matches(":focus-visible");
              if (index !== undefined && byKeys && !tv.watching) {
                wind(centre(index));
              }
            }}
            onPointerDown={() => setRolling(false)}
            onKeyDown={(event) => {
              const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
              if (!by || event.target !== track.current) return;
              event.preventDefault();
              setRolling(false);
              windBy(by);
            }}
          >
            {rolls.map((item, index) => (
              <Roll
                key={item.id}
                tape={item}
                before={rolls[index - 1]?.date}
                first={starts[index]}
                // Only the roll under the head is drawn again
                current={item === tape ? shot : undefined}
              />
            ))}
          </div>
          <div className="head-block" />
        </div>
        <div className="wrap deck">
          <div className="spool left" ref={left} aria-hidden="true">
            <i />
          </div>
          <div className="lcd">
            <span>{date}</span>
            <span>{tape.name}</span>
          </div>
          {single ? (
            <div className="drive single">
              <button type="button" onClick={() => watch(0)}>
                Watch on the TV
              </button>
            </div>
          ) : (
            <>
              <div className="slide">
                <input
                  type="range"
                  ref={seek}
                  min={0}
                  max={1000}
                  defaultValue={0}
                  aria-label="Position on the tape"
                  aria-valuetext={`${date}, ${tape.name}`}
                  onInput={(event) => {
                    setRolling(false);
                    const part = Number(event.currentTarget.value) / 1000;
                    wind(part * length(), true);
                  }}
                />
                <div className="years" ref={scale}>
                  {years.map(({ year, index, at }) => (
                    <button
                      key={year}
                      type="button"
                      style={{ left: `${at * 100}%` }}
                      aria-current={yearOf(tape.date) === year || undefined}
                      onClick={() => {
                        setRolling(false);
                        wind(centre(index));
                      }}
                    >
                      {year}
                    </button>
                  ))}
                </div>
              </div>
              <div className="drive">
                <button type="button" onClick={() => jump(-1)}>
                  ◄◄ Earlier
                </button>
                <button
                  type="button"
                  className="play"
                  onClick={() => {
                    if (rolling) pauseMusic();
                    else if (loadedTape) playMusic();
                    setRolling(!rolling);
                  }}
                >
                  {rolling ? "Pause" : "Play"}
                </button>
                <button type="button" onClick={() => jump(1)}>
                  Later ►►
                </button>
              </div>
            </>
          )}
          <div className="spool right" ref={right} aria-hidden="true">
            <i />
          </div>
        </div>
      </div>
      {tv.watching && (
        <Viewer
          ref={viewer}
          slides={slides}
          index={shot}
          onIndex={(index) => {
            setPicked(index);
            wind(centre(index), true);
          }}
          origin={() => frame(shot)}
          onClose={() => {
            tv.onClosed();
            frame(shot)?.focus({ preventScroll: true });
          }}
        >
          <Link href={`/shelf?tape=${tape.id}`}>Open this tape</Link>
        </Viewer>
      )}
    </main>
  );
}

interface RollProps {
  tape: TapeDto;
  /** The date of the previous tape. */
  before?: string;
  /** The number of its first photo among all. */
  first: number;
  current?: number;
}

const Roll = memo(function Roll({ tape, before, first, current }: RollProps) {
  const date = stamp(tape.date);
  return (
    <>
      {before && (
        <div className="gap">
          <p>{apart(before, tape.date)}</p>
          <div className="mag" />
        </div>
      )}
      <section className="roll">
        <h2>{tape.name}</h2>
        <ul className="frames">
          {tape.photos.map((photo, index) => (
            <li key={photo.id}>
              <button
                type="button"
                className={first + index === current ? "frame now" : "frame"}
                data-index={first + index}
                aria-label={`${tape.name}, ${stamp(dateOf(photo, tape))}, photo ${index + 1} of ${tape.photos.length}`}
              >
                <Shot photo={photo} version="thumb" alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
        <div className="mag">
          <span>{date}</span>
        </div>
      </section>
    </>
  );
});
