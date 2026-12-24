import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useState, type RefObject } from "react";
import type { ViewerHandle } from "@/components/sections/viewer";
import { withParams } from "@/utils/routes";
import { useOnHide } from "./use-on-hide";

interface Options {
  /** The page the television is on. */
  path: string;
  /** What else the address of this page keeps. */
  params?: Record<string, string | undefined>;
  /** The photos are loaded. */
  ready: boolean;
  /** The photo to show on the screen. */
  photoId?: string;
  /** The address asks for this photo: takes it, or says there is none. */
  onAsked: (photoId: string) => boolean;
  viewer: RefObject<ViewerHandle | null>;
}

/**
 * The television has an address of its own (`?photo=…`): Back puts it away
 * instead of leaving the page, and a reload keeps the photo on the screen.
 */
export function useTv(options: Options) {
  const { path, params, ready, photoId, onAsked, viewer } = options;
  const here = usePathname() === path;
  const search = useSearchParams();
  const asked = here ? search.get("photo") : null;

  // Only turning on follows the address; after that the address follows
  const [wasAsked, setWasAsked] = useState(false);
  const [watching, setWatching] = useState(false);
  if (ready && !!asked !== wasAsked) {
    setWasAsked(!!asked);
    if (asked && onAsked(asked)) setWatching(true);
  }

  useOnHide(() => {
    setWasAsked(false);
    setWatching(false);
  });

  const putAway = useEffectEvent(() => {
    if (here && watching) void viewer.current?.close();
  });
  useEffect(() => {
    if (!asked) putAway();
  }, [asked]);

  const address = withParams(path, {
    ...params,
    photo: asked && watching ? photoId : undefined,
  });
  const current = withParams(path, Object.fromEntries(search));
  useEffect(() => {
    if (!here || !ready || address === current) return;
    const write = () => {
      stop();
      // Back may have changed the address a moment ago
      const now = new URLSearchParams(location.search).get("photo");
      if (now === asked) history.replaceState({ tv: isOurs() }, "", address);
    };
    const stop = () => {
      clearTimeout(timer);
      document.removeEventListener("click", write, true);
    };
    // Browsers limit how often this is done, so held arrow keys wait. A click
    // does not: it may be on a link, and a late write would call it off
    const timer = setTimeout(write, asked ? 300 : 0);
    document.addEventListener("click", write, true);
    return stop;
  }, [here, ready, address, current, asked]);

  return {
    watching,
    watch(id: string) {
      history.pushState(
        { tv: true },
        "",
        withParams(path, { ...params, photo: id }),
      );
    },
    /** For when the television has been put away. */
    onClosed() {
      setWatching(false);
      // Leaving the page also closes it, but the address is not ours by then
      if (!asked || location.pathname !== path) return;
      if (isOurs()) history.back();
      else history.replaceState(null, "", withParams(path, params ?? {}));
    },
  };
}

/** Whether the television was turned on from this page, so Back leads to it. */
const isOurs = () => !!(history.state as { tv?: boolean } | null)?.tv;
