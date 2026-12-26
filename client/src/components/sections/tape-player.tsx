import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import type { TapeDto } from "@/api/generated/model";
import { useSongFile } from "@/hooks/use-file";
import { SeekBar } from "@/components/ui/seek-bar";
import {
  currentSong,
  nextSong,
  pauseMusic,
  playMusic,
  previousSong,
  putIn,
  seek,
  usePlayer,
  useSongTime,
} from "@/stores/player";
import { useViewerPrefs } from "@/stores/viewer";
import { plural } from "@/utils/format";

/** The music of one tape: what plays, where it is and the keys for it. */
export function TapePlayer({ tape }: { tape: TapeDto }) {
  const player = usePlayer();
  const time = useSongTime();
  const allowed = useViewerPrefs((state) => state.music);
  const { songs, shuffle } = tape;

  const inside = player.tapeId === tape.id;
  const on = inside && player.playing && allowed;
  // Shuffled songs get their order with the first Play
  const song = inside ? currentSong(player) : shuffle ? undefined : songs[0];
  // Found in advance: phones play only what starts right with the touch
  useSongFile(song);
  const number = inside ? player.turn + 1 : 1;

  function play(turn?: () => void) {
    useViewerPrefs.setState({ music: true });
    putIn(tape);
    turn?.();
    playMusic();
  }

  return (
    <div className="player" role="group" aria-label={`Music of ${tape.name}`}>
      <button
        className="main"
        type="button"
        aria-label={on ? "Pause music" : "Play music"}
        onClick={() => (on ? pauseMusic() : play())}
      >
        {on ? <Pause /> : <Play />}
      </button>
      <div className="now-playing">
        <div>
          <b title={song?.name}>{song?.name ?? "Shuffled playlist"}</b>
          {song && songs.length > 1 && (
            <span>
              {number}/{songs.length}
            </span>
          )}
        </div>
        {song ? (
          <SeekBar
            time={inside ? time : song.start}
            duration={song.duration}
            onSeek={(seconds) => {
              putIn(tape);
              seek(seconds);
            }}
          />
        ) : (
          <span>{plural(songs.length, "song")}</span>
        )}
      </div>
      {songs.length > 1 && (
        <div className="skip">
          <button
            type="button"
            aria-label="Previous song"
            onClick={() => play(previousSong)}
          >
            <SkipBack />
          </button>
          <button
            type="button"
            aria-label="Next song"
            onClick={() => play(nextSong)}
          >
            <SkipForward />
          </button>
        </div>
      )}
    </div>
  );
}
