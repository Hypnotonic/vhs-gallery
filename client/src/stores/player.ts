import { create } from "zustand";
import type { SongDto, TapeDto } from "@/api/generated/model";
import { useViewerPrefs } from "./viewer";

interface PlayerState {
  /** The tape whose music is in the player. */
  tapeId?: string;
  /** Its songs in the order they are played. */
  order: SongDto[];
  /** The number of the current one in this order. */
  turn: number;
  /** Changes whenever a song starts from its beginning, even the same one. */
  take: number;
  playing: boolean;
  /** Has been played since the tape was put in. */
  started: boolean;
}
type Tape = Pick<TapeDto, "id" | "songs" | "shuffle">;

/** One player for the whole site: the music goes on from page to page. */
export const usePlayer = create<PlayerState>(() => ({
  order: [],
  turn: 0,
  take: 0,
  playing: false,
  started: false,
}));

export const currentSong = ({ order, turn }: PlayerState) => order.at(turn);

/** Where the song of a take is now, in seconds. */
const useClock = create(() => ({ take: -1, time: 0 }));

export const tick = (take: number, time: number) =>
  useClock.setState({ take, time });

/** A song that has not been touched stands at its chosen start. */
function timeOf(player: PlayerState, clock: { take: number; time: number }) {
  return clock.take === player.take
    ? clock.time
    : (currentSong(player)?.start ?? 0);
}
export const songTime = () => timeOf(usePlayer.getState(), useClock.getState());
export function useSongTime() {
  const player = usePlayer();
  return timeOf(player, useClock());
}

type SeekListener = (time: number) => void;
let onSeek: SeekListener | undefined;
/** The sound itself listens here; only one at a time. */
export function listenToSeek(listener?: SeekListener) {
  onSeek = listener;
}
export function seek(time: number) {
  tick(usePlayer.getState().take, time);
  onSeek?.(time);
}

function deal({ songs, shuffle }: Tape) {
  const order = [...songs];
  if (!shuffle) return order;
  for (let i = order.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [order[i], order[k]] = [order[k], order[i]];
  }
  return order;
}

function load(tapeId: string | undefined, order: SongDto[]) {
  usePlayer.setState(({ take }) => ({
    tapeId,
    order,
    turn: 0,
    take: take + 1,
    playing: false,
    started: false,
  }));
}
function turnBy(by: number) {
  usePlayer.setState(({ order, turn, take }) => ({
    turn: order.length ? (turn + by + order.length) % order.length : 0,
    take: take + 1,
  }));
}

export const stopMusic = () => load(undefined, []);
export const pauseMusic = () => usePlayer.setState({ playing: false });
export const nextSong = () => turnBy(1);
export const previousSong = () => turnBy(-1);

/** Another tape replaces the one that is in; the same one plays on. */
export function putIn(tape: Tape) {
  if (usePlayer.getState().tapeId !== tape.id) load(tape.id, deal(tape));
}

/** Another tape was taken into the hands: the music of the last one stops. */
export function leaveFor(tapeId?: string) {
  if (usePlayer.getState().tapeId !== tapeId) stopMusic();
}

/** Plays what is in, unless the music is switched off or there is none. */
export function playMusic() {
  const on = useViewerPrefs.getState().music;
  if (on && usePlayer.getState().order.length) {
    usePlayer.setState({ playing: true, started: true });
  }
}

/** The playlist has been edited; a song that is still there plays on. */
export function updateMusic(tape: Tape) {
  const state = usePlayer.getState();
  if (state.tapeId !== tape.id) return;
  const song = currentSong(state);
  const order = deal(tape);
  const turn = order.findIndex((item) => item.id === song?.id);
  if (turn >= 0) usePlayer.setState({ order, turn });
  else load(tape.id, order);
}
