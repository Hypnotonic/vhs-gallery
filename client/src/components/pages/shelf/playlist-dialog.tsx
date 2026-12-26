import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { flushSync } from "react-dom";
import { explain } from "@/api/fetcher";
import type {
  PlaylistDto,
  SongDto,
  TapeDto,
  UploadSongDto,
} from "@/api/generated/model";
import { Dialog } from "@/components/ui/dialog";
import { useSongFile } from "@/hooks/use-file";
import { pauseMusic } from "@/stores/player";
import { useViewerPrefs } from "@/stores/viewer";
import { clock, playlistText, skipped } from "@/utils/format";
import { readSong, SONG_RULE } from "@/utils/songs";
import { MAX_SONGS, moveItem } from "@/utils/tapes";

interface Props {
  tape: TapeDto;
  /** Songs to add right away. */
  files?: File[];
  addSong: (song: UploadSongDto) => Promise<SongDto>;
  onSave: (playlist: PlaylistDto) => Promise<void>;
  onClose: () => void;
}

/** A draft of the playlist; it lands on the tape with Save. */
export function PlaylistDialog({
  tape,
  files,
  addSong,
  onSave,
  onClose,
}: Props) {
  const [songs, setSongs] = useState(tape.songs);
  const [shuffle, setShuffle] = useState(tape.shuffle);
  const [currentId, setCurrentId] = useState(tape.songs.at(0)?.id);
  const [progress, setProgress] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const [dragged, setDragged] = useState<number>();
  const [over, setOver] = useState<number>();
  const picker = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const alive = useRef(true);

  const at = Math.max(
    0,
    songs.findIndex((song) => song.id === currentId),
  );
  const current = songs.at(at);
  const busy = !!progress || saving;

  async function add(files: File[]) {
    if (busy || !files.length) return;
    setProblem("");
    const failed: string[] = [];
    let count = songs.length;
    let first: SongDto | undefined;
    for (const [index, file] of files.entries()) {
      setProgress(`Adding ${index + 1} of ${files.length}…`);
      if (count >= MAX_SONGS) {
        failed.push(
          `${file.name}: the tape is full, ${MAX_SONGS} songs at most`,
        );
        continue;
      }
      let ready;
      try {
        ready = await readSong(file);
      } catch (error) {
        failed.push(`${file.name}: ${(error as Error).message}`);
        continue;
      }
      try {
        const song = await addSong(ready);
        count++;
        first ??= song;
        setSongs((songs) => [...songs, song]);
      } catch (error) {
        failed.push(`${file.name}: ${explain(error)}`);
      }
      if (!alive.current) return;
    }
    if (first) setCurrentId(first.id);
    setProgress("");
    setProblem(skipped(failed, SONG_RULE));
  }

  const addFirst = useEffectEvent(() => void add(files ?? []));
  const started = useRef(false);
  useEffect(() => {
    alive.current = true;
    if (!started.current) addFirst();
    started.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** Changes the list at once, so that the focus can follow the song. */
  function update(next: SongDto[]) {
    flushSync(() => setSongs(next));
  }
  function move(from: number, to: number) {
    update(moveItem(songs, from, to));
    const row = list.current?.children[to];
    const tools = row?.querySelectorAll<HTMLButtonElement>(".tool");
    const again = tools?.[to < from ? 0 : 1];
    const target = again?.disabled
      ? row?.querySelector<HTMLElement>(".song")
      : again;
    target?.focus();
  }
  function remove(index: number) {
    const next = songs.toSpliced(index, 1);
    if (index === at) setCurrentId(next.at(Math.min(at, next.length - 1))?.id);
    update(next);
    const row = list.current?.children[Math.min(index, next.length - 1)];
    (row?.querySelector<HTMLElement>(".song") ?? addButton.current)?.focus();
  }

  async function save() {
    setSaving(true);
    try {
      await onSave({
        songs: songs.map(({ id, start }) => ({ id, start })),
        shuffle,
      });
    } catch (error) {
      setProblem(explain(error));
      setSaving(false);
    }
  }

  return (
    <Dialog
      labelledBy="playlist-title"
      onClose={onClose}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        void add([...event.dataTransfer.files]);
      }}
    >
      <div className="body">
        <h2 id="playlist-title">Music for “{tape.name}”</h2>
        {problem && (
          <p className="problem" role="alert">
            {problem}
          </p>
        )}
        {songs.length === 0 && (
          <p className="file">
            No songs yet. Add one or a whole playlist; they play in order while
            the photos change.
          </p>
        )}
        {songs.length > 0 && (
          <ol className="songs" aria-label="Songs" ref={list}>
            {songs.map((song, index) => (
              <li
                key={song.id}
                className={[index === at && "now", index === over && "over"]
                  .filter(Boolean)
                  .join(" ")}
                draggable
                onDragStart={(event) => {
                  setDragged(index);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", song.name);
                }}
                onDragOver={() => {
                  if (dragged !== undefined && dragged !== index) {
                    setOver(index);
                  }
                }}
                onDragLeave={() => setOver(undefined)}
                onDrop={() => {
                  if (dragged !== undefined) {
                    setSongs(moveItem(songs, dragged, index));
                  }
                }}
                onDragEnd={() => {
                  setDragged(undefined);
                  setOver(undefined);
                }}
              >
                <button
                  type="button"
                  className="song"
                  aria-pressed={index === at}
                  onClick={() => setCurrentId(song.id)}
                >
                  <span className="num">{index + 1}.</span>
                  <span className="title">{song.name}</span>
                  <span className="len">{clock(song.duration)}</span>
                </button>
                <button
                  type="button"
                  className="tool"
                  title="Move up"
                  aria-label={`Move up: ${song.name}`}
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="tool"
                  title="Move down"
                  aria-label={`Move down: ${song.name}`}
                  disabled={index === songs.length - 1}
                  onClick={() => move(index, index + 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="tool"
                  title="Remove"
                  aria-label={`Remove: ${song.name}`}
                  onClick={() => remove(index)}
                >
                  ×
                </button>
              </li>
            ))}
          </ol>
        )}
        <div className="more">
          <button
            className="cancel"
            type="button"
            ref={addButton}
            disabled={busy}
            onClick={() => picker.current?.click()}
          >
            {progress || "Add songs"}
          </button>
          {songs.length > 1 && (
            <button
              className="cancel"
              type="button"
              disabled={busy}
              onClick={() => {
                update([]);
                addButton.current?.focus();
              }}
            >
              Remove all
            </button>
          )}
          <span>{songs.length > 0 && playlistText(songs)}</span>
        </div>
        {current && (
          <StartPicker
            key={current.id}
            song={current}
            number={at + 1}
            onStart={(start) =>
              setSongs((songs) =>
                songs.map((song) =>
                  song.id === current.id ? { ...song, start } : song,
                ),
              )
            }
          />
        )}
        {songs.length > 1 && (
          <label className="tick shuffle">
            <input
              type="checkbox"
              checked={shuffle}
              onChange={(event) => setShuffle(event.target.checked)}
            />{" "}
            Shuffle the songs
          </label>
        )}
        <div className="actions">
          <button className="btn" type="button" disabled={busy} onClick={save}>
            Save playlist
          </button>
          <button className="cancel" type="button" onClick={onClose}>
            Cancel
          </button>
        </div>
        <SongInput ref={picker} onFiles={add} />
      </div>
    </Dialog>
  );
}

/** The hidden button of the browser that opens the list of files. */
export function SongInput({
  ref,
  onFiles,
}: {
  ref: React.Ref<HTMLInputElement>;
  onFiles: (files: File[]) => void;
}) {
  return (
    <input
      type="file"
      ref={ref}
      accept="audio/*"
      multiple
      hidden
      onChange={(event) => {
        const files = [...(event.target.files ?? [])];
        event.target.value = "";
        if (files.length) onFiles(files);
      }}
    />
  );
}

interface StartProps {
  song: SongDto;
  number: number;
  onStart: (seconds: number) => void;
}

/** The picture of the sound: slide to where the song should start. */
function StartPicker({ song, number, onStart }: StartProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const { src } = useSongFile(song);
  const [listening, setListening] = useState(false);
  const { peaks, start, duration } = song;

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const { width, height } = context.canvas;
    const top = Math.max(0.01, ...peaks);
    const step = width / peaks.length;
    context.clearRect(0, 0, width, height);
    peaks.forEach((peak, i) => {
      const h = 8 + (peak / top) * 130;
      context.fillStyle =
        i / peaks.length < start / duration ? "#5F544A" : "#F0954D";
      context.fillRect(i * step + 1, (height - h) / 2, step * 0.62, h);
    });
  }, [peaks, start, duration]);

  function listen() {
    const player = audio.current;
    if (!player) return;
    if (listening) {
      player.pause();
      return;
    }
    pauseMusic();
    player.volume = useViewerPrefs.getState().volume / 100;
    player.currentTime = start;
    player.play().catch(() => setListening(false));
  }
  function slide(event: ChangeEvent<HTMLInputElement>) {
    const seconds = Number(event.target.value);
    onStart(seconds);
    if (listening && audio.current) audio.current.currentTime = seconds;
  }

  return (
    <div>
      <div className="pick">
        <canvas ref={canvas} width={872} height={152} aria-hidden="true" />
        <input
          type="range"
          min={0}
          max={Math.max(0, duration - 1)}
          step={0.5}
          value={start}
          aria-label="Where the music starts"
          aria-valuetext={clock(start)}
          onChange={slide}
        />
      </div>
      <div className="from">
        <span>
          Song {number} starts at {clock(start)}
        </span>
        <button className="cancel" type="button" onClick={listen}>
          {listening ? "Stop" : "Listen"}
        </button>
      </div>
      <audio
        ref={audio}
        src={src}
        preload="none"
        onPlay={() => setListening(true)}
        onPause={() => setListening(false)}
        onEnded={() => setListening(false)}
      />
    </div>
  );
}
