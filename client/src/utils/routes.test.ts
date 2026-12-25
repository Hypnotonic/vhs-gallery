import { describe, expect, it } from "vitest";
import { loginPath, pathAfterLogin, withParams } from "./routes";

describe("the way through the login page", () => {
  it("leads back to where the person was going", () => {
    for (const path of [
      "/timeline",
      "/account",
      "/admin",
      "/shelf?tape=a&photo=b",
    ]) {
      const { search } = new URL(loginPath(path), "http://localhost");
      expect(pathAfterLogin(search)).toBe(path);
    }
  });
  it("is short when it leads to the shelf anyway", () => {
    expect(loginPath("/shelf")).toBe("/login");
    expect(pathAfterLogin("")).toBe("/shelf");
  });
  it("never leads to another site or to an unknown page", () => {
    for (const next of [
      "https://evil.example/shelf",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "/login",
      "/shelfish",
    ]) {
      const search = `?next=${encodeURIComponent(next)}`;
      expect(pathAfterLogin(search)).toBe("/shelf");
    }
  });
});

it("leaves out empty parameters", () => {
  expect(withParams("/shelf", { tape: "a", photo: undefined })).toBe(
    "/shelf?tape=a",
  );
  expect(withParams("/shelf", {})).toBe("/shelf");
});
