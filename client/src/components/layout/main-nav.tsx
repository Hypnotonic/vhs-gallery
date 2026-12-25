"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthSession } from "@/api/generated/endpoints";
import { currentSong, pauseMusic, playMusic, usePlayer } from "@/stores/player";
import { useViewerPrefs } from "@/stores/viewer";

export function MainNav() {
  const pathname = usePathname();
  const { data: session } = useAuthSession();
  const link = (href: string, text: string) => (
    <Link href={href} aria-current={pathname === href ? "page" : undefined}>
      {text}
    </Link>
  );
  return (
    <nav className="wrap" aria-label="Main">
      <div className="links">
        {link("/shelf", "Shelf")}
        {link("/timeline", "Timeline")}
      </div>
      <Link className="nav-pill" href="/shelf">
        VHS GALLERY
      </Link>
      <div className="links">
        <MusicSwitch />
        {session?.isAdmin && link("/admin", "Admin")}
        {link("/account", "Account")}
      </div>
    </nav>
  );
}

/** What plays now, on every page; a click pauses it or goes on. */
function MusicSwitch() {
  const song = usePlayer(currentSong);
  const { playing, started } = usePlayer();
  const music = useViewerPrefs((state) => state.music);
  if (!song || !started) return null;
  const on = playing && music;
  return (
    <button
      type="button"
      className="music-switch"
      title={song.name}
      aria-label={`${on ? "Pause" : "Play"} music: ${song.name}`}
      onClick={() => {
        if (on) return pauseMusic();
        useViewerPrefs.setState({ music: true });
        playMusic();
      }}
    >
      {on ? <Pause /> : <Play />}
      <span>{song.name}</span>
    </button>
  );
}
