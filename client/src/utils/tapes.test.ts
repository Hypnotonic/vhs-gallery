import { describe, expect, it } from "vitest";
import type { TapeDto } from "@/api/generated/model";
import { moveItem, movePhoto, newestFirst } from "./tapes";

const tape = (id: string, date: string, photos: string[]): TapeDto => ({
  id,
  name: id,
  genre: "Home",
  date,
  color: "#F0954D",
  shuffle: false,
  songs: [],
  photos: photos.map((photo) => ({ id: photo, look: "Original" })),
});
const order = (tapes: TapeDto[]) =>
  tapes.map((item) => item.photos.map((photo) => photo.id).join(""));

describe("tapes", () => {
  const tapes = [
    tape("one", "1994-08-14", ["a", "b", "c"]),
    tape("two", "1999-01-01", ["d"]),
  ];

  it("puts the newest first and keeps the original list", () => {
    expect(newestFirst(tapes).map((item) => item.id)).toEqual(["two", "one"]);
    expect(tapes[0].id).toBe("one");
  });

  it("moves an item both ways", () => {
    expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
  });

  it("moves a photo within a tape, to another one and back", () => {
    expect(order(movePhoto(tapes, "c", "one", 0))).toEqual(["cab", "d"]);
    const moved = movePhoto(tapes, "b", "two", 1);
    expect(order(moved)).toEqual(["ac", "db"]);
    expect(order(movePhoto(moved, "b", "one", 1))).toEqual(["abc", "d"]);
    expect(movePhoto(tapes, "nobody", "two", 0)).toBe(tapes);
  });
});
