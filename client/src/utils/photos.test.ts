import { describe, expect, it } from "vitest";
import { damageOf, filmOf } from "./photos";

describe("wear", () => {
  it("is as it was drawn in the middle", () => {
    expect(filmOf(50)).toBe(1);
    expect(damageOf("WornTape", 50)).toBe(1);
    expect(damageOf("HomeVideo", 50)).toBe(1);
    expect(damageOf("Original", 50)).toBe(0);
  });
  it("leaves nothing at 0", () => {
    expect(filmOf(0)).toBe(0);
    expect(damageOf("WornTape", 0)).toBe(0);
    expect(damageOf("Original", 0)).toBe(0);
  });
  it("is the same at the end for every look", () => {
    expect(filmOf(100)).toBe(1);
    expect(damageOf("HomeVideo", 100)).toBe(2);
    expect(damageOf("Original", 100)).toBe(2);
  });
});
