import { describe, expect, it } from "vitest";
import {
  apart,
  clock,
  counter,
  playlistText,
  plural,
  skipped,
  stamp,
} from "./format";

describe("format", () => {
  it("writes dates and numbers as a camcorder", () => {
    expect(stamp("1994-08-14")).toBe("AUG 14 1994");
    expect(counter(2, 12)).toBe("03/12");
    expect(clock(187.6)).toBe("3:07");
    expect([plural(1, "tape"), plural(0, "tape")]).toEqual([
      "1 tape",
      "0 tapes",
    ]);
  });

  it("tells how far apart two tapes are", () => {
    expect(apart("1994-08-01", "1994-08-31")).toBe("the same month");
    expect(apart("1994-12-31", "1995-01-01")).toBe("1 month later");
    expect(apart("1994-08-14", "1996-07-14")).toBe("23 months later");
    expect(apart("1994-08-14", "1997-03-21")).toBe("3 years later");
  });

  it("sums up a playlist", () => {
    const song = { name: "Slow waves", duration: 65 };
    expect(playlistText([song])).toBe("Slow waves, 1:05");
    expect(playlistText([song, song])).toBe("2 songs, 2:10");
  });

  it("lists a few skipped files and counts many", () => {
    expect(skipped([], "Rule.")).toBe("");
    expect(skipped(["a: too big.", "b: broken"], "Rule.")).toBe(
      "Skipped a: too big; b: broken.",
    );
    expect(skipped(["a", "b", "c", "d"], "Rule.")).toBe(
      "Skipped 4 files. Rule.",
    );
  });
});
