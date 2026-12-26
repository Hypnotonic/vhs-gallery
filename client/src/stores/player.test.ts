import { beforeEach, describe, expect, it } from "vitest";
import {
  currentSong,
  leaveFor,
  nextSong,
  playMusic,
  previousSong,
  putIn,
  seek,
  songTime,
  stopMusic,
  updateMusic,
  usePlayer,
} from "./player";
import { useViewerPrefs } from "./viewer";

const tape = (id: string, songs: string) => ({
  id,
  shuffle: false,
  songs: [...songs].map((name) => ({
    id: name,
    name,
    duration: 60,
    start: 0,
    peaks: [],
    local: false,
  })),
});
const now = () => currentSong(usePlayer.getState())?.id;
const playing = () => usePlayer.getState().playing;

describe("player", () => {
  beforeEach(() => {
    useViewerPrefs.setState({ music: true });
    stopMusic();
    putIn(tape("one", "abc"));
    playMusic();
  });

  it("goes round the list", () => {
    seek(30);
    expect(songTime()).toBe(30);
    nextSong();
    expect([now(), songTime()]).toEqual(["b", 0]);
    nextSong();
    nextSong();
    expect(now()).toBe("a");
    previousSong();
    expect(now()).toBe("c");
  });

  it("plays on for the same tape and stops for another", () => {
    nextSong();
    putIn(tape("one", "abc"));
    leaveFor("one");
    expect([now(), playing()]).toEqual(["b", true]);
    putIn(tape("two", "x"));
    expect([now(), playing()]).toEqual(["x", false]);
    playMusic();
    leaveFor("one");
    expect([now(), playing()]).toEqual([undefined, false]);
  });

  it("follows the edited playlist", () => {
    nextSong();
    seek(20);
    updateMusic(tape("two", "z"));
    updateMusic(tape("one", "cab"));
    expect([now(), playing(), songTime()]).toEqual(["b", true, 20]);
    updateMusic(tape("one", "ca"));
    expect([now(), playing()]).toEqual(["c", false]);
  });

  it("is silent when switched off or empty", () => {
    putIn(tape("empty", ""));
    playMusic();
    expect(playing()).toBe(false);
    useViewerPrefs.setState({ music: false });
    putIn(tape("one", "a"));
    playMusic();
    expect(playing()).toBe(false);
  });
});
