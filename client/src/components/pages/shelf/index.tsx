"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAccountFind } from "@/api/generated/endpoints";
import type {
  CreateTapeDto,
  Genre,
  PlaylistDto,
  TapeDto,
} from "@/api/generated/model";
import { Viewer, type ViewerHandle } from "@/components/sections/viewer";
import { useOnHide } from "@/hooks/use-on-hide";
import { useTv } from "@/hooks/use-tv";
import { useTapes } from "@/hooks/use-tapes";
import { leaveFor } from "@/stores/player";
import { notify, say } from "@/stores/toast";
import { plural, skipped } from "@/utils/format";
import {
  PHOTO_RULE,
  PHOTO_TYPES,
  readPhotos,
  type NewPhoto,
} from "@/utils/photos";
import { isMusic } from "@/utils/songs";
import { COLORS, GENRES, leastUsed, SLEEVES } from "@/utils/tapes";
import { Cabinet } from "./cabinet";
import { Hand } from "./hand";
import { LabelDialog } from "./label-dialog";
import { PhotoActions } from "./photo-actions";
import { PlaylistDialog, SongInput } from "./playlist-dialog";
import { UploadDialog } from "./upload-dialog";

type Opened =
  | { type: "label"; tape?: TapeDto }
  | { type: "music"; tapeId: string; files?: File[] }
  | {
      type: "upload";
      tapeId: string;
      photos: NewPhoto[];
      problem: string;
      /** Songs dropped together with the photos wait for their turn. */
      music: File[];
    };

const FILTERS = ["All", ...GENRES] as const;
const COLOR_LIST = Object.values(COLORS);

export default function Shelf() {
  const { tapes, ...actions } = useTapes();
  const { data: account } = useAccountFind();

  const [selectedId, setSelectedId] = useState<string>();
  const [shot, setShot] = useState(0);
  const [picks, setPicks] = useState(0);
  const [filter, setFilter] = useState<Genre | "All">("All");
  const [freshId, setFreshId] = useState<string>();
  const [opened, setOpened] = useState<Opened>();
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState<{ tapeId: string; text: string }>();

  const spines = useRef<HTMLUListElement>(null);
  const hand = useRef<HTMLElement>(null);
  const screen = useRef<HTMLButtonElement>(null);
  const viewer = useRef<ViewerHandle>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const songInput = useRef<HTMLInputElement>(null);

  const inGenre = (genre: Genre | "All") =>
    tapes?.filter((tape) => genre === "All" || tape.genre === genre) ?? [];
  const shown = inGenre(filter);
  const tape = tapes?.find((item) => item.id === selectedId) ?? tapes?.at(0);
  const count = tape?.photos.length ?? 0;
  const at = Math.max(0, Math.min(shot, count - 1));

  // On coming here the address picks the tape: a link from the timeline or a
  // reload. After that the address only follows what is picked
  const here = usePathname() === "/shelf";
  const linked = useSearchParams().get("tape");
  const [followed, setFollowed] = useState(false);
  if (here && !followed) {
    setFollowed(true);
    if (linked) {
      setSelectedId(linked);
      setShot(0);
      setFilter("All");
    }
  }
  const { watching, watch, onClosed } = useTv({
    path: "/shelf",
    params: { tape: selectedId && tape?.id },
    ready: !!tapes,
    photoId: tape?.photos.at(at)?.id,
    viewer,
    onAsked(photoId) {
      const has = (item: TapeDto) =>
        item.photos.some((photo) => photo.id === photoId);
      const owner = tapes?.find(has);
      if (!owner) return false;
      setSelectedId(owner.id);
      setShot(owner.photos.findIndex((photo) => photo.id === photoId));
      return true;
    },
  });

  const openedTape =
    opened && "tapeId" in opened
      ? tapes?.find((item) => item.id === opened.tapeId)
      : undefined;

  useOnHide(() => {
    setOpened(undefined);
    setFollowed(false);
  });

  // A photo dropped past a tape must not replace the page
  useEffect(() => {
    const keep = (event: DragEvent) => event.preventDefault();
    window.addEventListener("dragover", keep);
    window.addEventListener("drop", keep);
    return () => {
      window.removeEventListener("dragover", keep);
      window.removeEventListener("drop", keep);
    };
  }, []);

  /** Takes a tape into the hands, wherever it stands. */
  function pick(next?: TapeDto, photo = 0) {
    leaveFor(next?.id);
    setSelectedId(next?.id);
    setShot(photo);
    setPicks((value) => value + 1);
    setProblem(undefined);
    if (next) {
      setFilter((genre) => (genre === next.genre ? genre : "All"));
    }
  }
  const focusTape = (id?: string) =>
    requestAnimationFrame(() =>
      spines.current
        ?.querySelector<HTMLElement>(id ? `[data-tape="${id}"]` : ".blank")
        ?.focus({ preventScroll: true }),
    );
  function select(next: TapeDto) {
    leaveFor(next.id);
    setSelectedId(next.id);
    setShot(0);
    setPicks(picks + 1);
    setProblem(undefined);
    // On a narrow screen the tape in the hands is above the shelf
    if (matchMedia("(max-width: 960px)").matches) {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      hand.current?.scrollIntoView({
        behavior: calm ? "auto" : "smooth",
        block: "start",
      });
    }
  }
  function showGenre(genre: Genre | "All") {
    setFilter(genre);
    const list = inGenre(genre);
    if (list.length && tape && !list.includes(tape)) {
      leaveFor(list[0].id);
      setSelectedId(list[0].id);
      setShot(0);
      setPicks(picks + 1);
    }
  }

  async function saveLabel(label: CreateTapeDto) {
    if (opened?.type !== "label") return;
    if (opened.tape) {
      const { id } = opened.tape;
      await actions.updateTape(id, label);
      setFilter((genre) => (genre === label.genre ? genre : "All"));
      say("Label saved.");
      setOpened(undefined);
      focusTape(id);
    } else {
      const created = await actions.createTape(label);
      setOpened(undefined);
      setFreshId(created.id);
      pick(created);
      say(`${created.name} is on the shelf.`);
      focusTape(created.id);
    }
  }

  function removeTape(removed: TapeDto) {
    const index = Math.max(0, shown.indexOf(removed));
    const rest = shown.filter((item) => item !== removed);
    const next =
      rest.at(Math.min(index, rest.length - 1)) ??
      tapes?.find((item) => item !== removed);
    actions.removeTape(removed);
    leaveFor(next?.id);
    if (tapes?.length === 1) setFilter("All");
    setSelectedId(next?.id);
    setShot(0);
    setPicks(picks + 1);
    setProblem(undefined);
    focusTape(shown.includes(removed) && rest.length ? next?.id : undefined);
    notify(`“${removed.name}” deleted.`, () => {
      actions.restoreTape(removed);
      setFreshId(removed.id);
      pick(removed);
      focusTape(removed.id);
    });
  }

  /** Photos are recorded first, then the music is set up. */
  async function addFiles(to: TapeDto, files: File[]) {
    if (reading || opened) return;
    const music = files.filter(isMusic);
    const rest = files.filter((file) => !isMusic(file));
    if (!rest.length) {
      setOpened({ type: "music", tapeId: to.id, files: music });
      return;
    }
    setReading(true);
    const { photos, failed } = await readPhotos(
      rest,
      account?.look ?? "Original",
    );
    setReading(false);
    const text = skipped(failed, PHOTO_RULE);
    if (photos.length) {
      setOpened({
        type: "upload",
        tapeId: to.id,
        photos,
        problem: text,
        music,
      });
      return;
    }
    pick(to);
    setProblem({ tapeId: to.id, text });
    if (music.length) {
      setOpened({ type: "music", tapeId: to.id, files: music });
    }
  }
  function closeUpload() {
    if (opened?.type !== "upload") return;
    const { tapeId, music } = opened;
    setOpened(
      music.length ? { type: "music", tapeId, files: music } : undefined,
    );
  }
  function finishUpload(
    to: TapeDto,
    first: number,
    result: { sent: number; problem: string },
  ) {
    closeUpload();
    pick(to, result.sent ? first : 0);
    if (result.problem) setProblem({ tapeId: to.id, text: result.problem });
    if (result.sent) {
      say(`${plural(result.sent, "photo")} added to ${to.name}.`);
    }
    actions.refresh();
  }

  async function savePlaylist(to: TapeDto, playlist: PlaylistDto) {
    await actions.savePlaylist(to, playlist);
    setOpened(undefined);
    if (to.id !== tape?.id) pick(to);
    say(`Playlist saved on ${to.name}.`);
  }
  /** Takes the photo on the screen out of its tape, with a way back. */
  async function takeOut(from: TapeDto, to?: TapeDto) {
    const photo = from.photos[at];
    // Nothing would be left to watch
    if (count === 1) await viewer.current?.close();
    if (to) actions.movePhoto(photo.id, to.id, to.photos.length);
    else actions.removePhoto(photo.id);
    setShot(Math.max(0, Math.min(at, count - 2)));
    notify(to ? `Moved to “${to.name}”.` : "Photo deleted.", () => {
      if (to) actions.movePhoto(photo.id, from.id, at);
      else actions.restorePhoto(photo, from.id, at);
      setSelectedId(from.id);
      setShot(at);
      setFilter((genre) => (genre === from.genre ? genre : "All"));
    });
  }
  function makeCover(of: TapeDto) {
    actions.movePhoto(of.photos[at].id, of.id, 0);
    setShot(0);
    say("New cover set.");
  }

  const photoTotal =
    tapes?.reduce((sum, item) => sum + item.photos.length, 0) ?? 0;
  let summary = "Rewinding…";
  if (tapes) {
    summary = tapes.length
      ? `${plural(tapes.length, "tape")}, ${plural(photoTotal, "photo")}`
      : "No tapes yet";
  }

  return (
    <main
      className={tapes ? undefined : "loading"}
      style={{ "--glow": tape?.color ?? "#8A5A3C" }}
    >
      <div className="glow" />
      <div className="wrap">
        <div className="head">
          <div>
            <h1>{account ? `${account.name}’s shelf` : "Your shelf"}</h1>
            <p className="count">{summary}</p>
          </div>
          <button
            className="btn"
            type="button"
            onClick={() => setOpened({ type: "label" })}
          >
            Record a new tape
          </button>
        </div>
        <div
          className="filters"
          role="group"
          aria-label="Show genre"
          hidden={!tapes?.length}
        >
          {FILTERS.map((genre) => (
            <button
              key={genre}
              type="button"
              aria-pressed={genre === filter}
              onClick={() => showGenre(genre)}
            >
              {genre}
            </button>
          ))}
        </div>
        <div className="cols">
          <Cabinet
            ref={spines}
            tapes={tapes && shown}
            selectedId={tape?.id}
            freshId={freshId}
            empty={
              tapes?.length && !shown.length
                ? `No ${filter} tapes yet.`
                : undefined
            }
            onSelect={select}
            onFiles={(to, files) => void addFiles(to, files)}
            onNew={() => setOpened({ type: "label" })}
          />
          <Hand
            ref={hand}
            screenRef={screen}
            tape={tape}
            loading={!tapes}
            shot={at}
            onShot={setShot}
            picks={picks}
            problem={problem?.tapeId === tape?.id ? problem?.text : undefined}
            reading={reading}
            onWatch={() => tape && count && watch(tape.photos[at].id)}
            onNew={() => setOpened({ type: "label" })}
            onAddPhotos={() => photoInput.current?.click()}
            onAddMusic={() => songInput.current?.click()}
            onEditMusic={() =>
              tape && setOpened({ type: "music", tapeId: tape.id })
            }
            onEdit={() => setOpened({ type: "label", tape })}
            onRemove={() => tape && removeTape(tape)}
            onFiles={(files) => tape && void addFiles(tape, files)}
          />
        </div>
      </div>
      <input
        type="file"
        ref={photoInput}
        accept={PHOTO_TYPES}
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (tape && files.length) void addFiles(tape, files);
        }}
      />
      <SongInput
        ref={songInput}
        onFiles={(files) =>
          tape && setOpened({ type: "music", tapeId: tape.id, files })
        }
      />

      {opened?.type === "label" && (
        <LabelDialog
          tape={opened.tape}
          suggested={{
            genre: filter === "All" ? "Family" : filter,
            color: leastUsed(COLOR_LIST, tapes?.map((t) => t.color) ?? []),
            sleeve: leastUsed(SLEEVES, tapes?.map((t) => t.sleeve) ?? []),
          }}
          onSave={saveLabel}
          onClose={() => setOpened(undefined)}
        />
      )}
      {opened?.type === "upload" && openedTape && (
        <UploadDialog
          tape={openedTape}
          photos={opened.photos}
          problem={opened.problem}
          send={(data) => actions.addPhoto(openedTape.id, data)}
          onDone={(result) =>
            finishUpload(openedTape, openedTape.photos.length, result)
          }
          onClose={closeUpload}
        />
      )}
      {opened?.type === "music" && openedTape && (
        <PlaylistDialog
          tape={openedTape}
          files={opened.files}
          addSong={(song) => actions.addSong(openedTape.id, song)}
          onSave={(playlist) => savePlaylist(openedTape, playlist)}
          onClose={() => setOpened(undefined)}
        />
      )}
      {watching && tape && count > 0 && (
        <Viewer
          ref={viewer}
          slides={tape.photos.map((photo) => ({ photo, tape }))}
          index={at}
          onIndex={setShot}
          origin={() => screen.current}
          onClose={() => {
            onClosed();
            screen.current?.focus({ preventScroll: true });
          }}
        >
          <PhotoActions
            index={at}
            others={tapes?.filter((item) => item !== tape) ?? []}
            onCover={() => makeCover(tape)}
            onMove={(to) => void takeOut(tape, to)}
            onDelete={() => void takeOut(tape)}
          />
        </Viewer>
      )}
    </main>
  );
}
