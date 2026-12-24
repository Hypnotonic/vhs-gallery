import { clock } from "@/utils/format";

interface Props {
  time: number;
  duration: number;
  onSeek: (seconds: number) => void;
}

/** Winds a song: where it is now and how long it is. */
export function SeekBar({ time, duration, onSeek }: Props) {
  const now = Math.min(time, duration);
  return (
    <div className="seek">
      <span>{clock(now)}</span>
      <input
        type="range"
        min={0}
        max={duration}
        step="any"
        value={now}
        aria-label="Position in the song"
        aria-valuetext={`${clock(now)} of ${clock(duration)}`}
        style={{ "--done": `${(now / duration) * 100}%` }}
        onChange={(event) => onSeek(Number(event.target.value))}
        onKeyDown={(event) => {
          const by = { ArrowLeft: -5, ArrowRight: 5 }[event.key];
          if (!by) return;
          event.preventDefault();
          onSeek(Math.min(duration, Math.max(0, now + by)));
        }}
      />
      <span>{clock(duration)}</span>
    </div>
  );
}
