import { afterEach, describe, expect, it, vi } from "vitest";
import { fetcher } from "./fetcher";

const answer = (body: string, status = 200) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body, { status })),
  );

afterEach(() => vi.unstubAllGlobals());

describe("fetcher", () => {
  it("sends the request through /api and parses the answer", async () => {
    answer('{"status":"ok"}');
    await expect(fetcher("/health")).resolves.toEqual({ status: "ok" });
    expect(fetch).toHaveBeenCalledWith("/api/health", undefined);
  });

  it("joins the messages of an API error", async () => {
    answer('{"message":["Too short","No date"]}', 400);
    await expect(fetcher("/tapes")).rejects.toMatchObject({
      status: 400,
      message: "Too short\nNo date",
    });
  });

  it("survives an error page that is not JSON", async () => {
    answer("<html>", 502);
    await expect(fetcher("/tapes")).rejects.toThrow("Server error (502)");
  });
});
