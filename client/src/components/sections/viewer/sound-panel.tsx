import { playMusic } from "@/stores/player";
import { useViewerPrefs } from "@/stores/viewer";

export function SoundPanel({ hasMusic }: { hasMusic: boolean }) {
  const { music, hiss, volume } = useViewerPrefs();
  const set = useViewerPrefs.setState;
  return (
    <div className="sound" role="group" aria-label="Sound">
      <button
        type="button"
        disabled={!hasMusic}
        aria-pressed={hasMusic && music}
        onClick={() => {
          set({ music: !music });
          if (!music) playMusic();
        }}
      >
        Music <b>{hasMusic ? (music ? "on" : "off") : "none"}</b>
      </button>
      <button
        type="button"
        aria-pressed={hiss}
        onClick={() => set({ hiss: !hiss })}
      >
        Tape hiss <b>{hiss ? "on" : "off"}</b>
      </button>
      <label>
        Volume{" "}
        <input
          type="range"
          min={0}
          max={100}
          value={volume}
          onChange={(event) => set({ volume: Number(event.target.value) })}
        />
      </label>
    </div>
  );
}
