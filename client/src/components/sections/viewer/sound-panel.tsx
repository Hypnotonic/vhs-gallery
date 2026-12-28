import { useSyncExternalStore } from "react";
import { playMusic } from "@/stores/player";
import { useViewerPrefs } from "@/stores/viewer";

/** On an iPhone only the buttons on its side change the volume of music. */
let volumeWorks: boolean | undefined;
function canSetVolume() {
  if (volumeWorks === undefined) {
    const audio = new Audio();
    audio.volume = 0.5;
    volumeWorks = audio.volume === 0.5;
  }
  return volumeWorks;
}
const never = () => () => {};

export function SoundPanel({ hasMusic }: { hasMusic: boolean }) {
  const { music, hiss, volume } = useViewerPrefs();
  const set = useViewerPrefs.setState;
  const hasVolume = useSyncExternalStore(never, canSetVolume, () => true);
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
      {hasVolume && (
        <label>
          Volume{" "}
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            // Nothing to hear, nothing to turn
            disabled={!hiss && !(hasMusic && music)}
            onChange={(event) => set({ volume: Number(event.target.value) })}
          />
        </label>
      )}
    </div>
  );
}
