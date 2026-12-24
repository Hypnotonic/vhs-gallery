"use client";

import Link from "next/link";
import { useState } from "react";
import { EntryLink } from "@/components/layout/entry-link";
import { Television, type DemoTape } from "./television";

const TAPES: (DemoTape & {
  name: string;
  genre: string;
  color: string;
  glow: string;
})[] = [
  {
    name: "Summer, sea",
    genre: "Family",
    date: "AUG 14 1994",
    color: "#F0954D",
    glow: "#F0954D",
    start: 754,
    scene: "sea",
  },
  {
    name: "Road trip",
    genre: "Trip",
    date: "SEP 02 1996",
    color: "#2BAFAA",
    glow: "#C99A5E",
    start: 2291,
    scene: "road",
  },
  {
    name: "Birthday #7",
    genre: "Party",
    date: "MAR 21 1997",
    color: "#E4432B",
    glow: "#E4632B",
    start: 128,
    scene: "cake",
  },
  {
    name: "First snow",
    genre: "Home",
    date: "DEC 24 1998",
    color: "#F5C542",
    glow: "#5C86C4",
    start: 3605,
    scene: "snow",
  },
];

/** The evening room: a television and a shelf of tapes to put into it. */
export function Room() {
  const [current, setCurrent] = useState(0);
  const [plays, setPlays] = useState(0);
  const tape = TAPES[current];
  const year = tape.date.slice(-4);

  return (
    <header className="room" style={{ "--glow": tape.glow }}>
      <div className="glow" />
      <nav className="wrap" aria-label="Main">
        <div className="nav-links">
          <a href="#shelf">The shelf</a>
          <a href="#how">How it works</a>
        </div>
        <Link className="nav-pill" href="/">
          VHS GALLERY
        </Link>
        <div className="nav-links">
          <EntryLink href="/login" member="My shelf">
            Log in
          </EntryLink>
        </div>
      </nav>

      <div className="wrap hero">
        <div>
          {/* A new key replays the glitch */}
          <h1 key={plays} className={plays ? "glitch" : undefined}>
            Your photos deserve better than a folder.
          </h1>
          <p className="hero-sub">
            VHS Gallery turns files scattered across drives and disks into a
            single shelf of tapes. Organized, playable, and exactly as analog as
            you want.
          </p>
          <EntryLink className="btn" href="/register" member="Open my shelf →">
            Start recording →
          </EntryLink>
        </div>
        <Television tape={tape} plays={plays} />
      </div>
      <div className="plank" />

      <section className="shelf" id="shelf" aria-label="Shelf of tapes">
        <ul className="wrap tapes">
          {TAPES.map((item, index) => (
            <li key={item.name}>
              <button
                className="tape"
                type="button"
                aria-pressed={index === current}
                style={{ "--c": item.color }}
                onClick={() => {
                  setCurrent(index);
                  setPlays(plays + 1);
                }}
              >
                <span className="sticker">
                  <span className="name">{item.name}</span>
                  <span className="meta">
                    <span>{item.genre}</span>
                    <span>{item.date.slice(-4)}</span>
                  </span>
                </span>
                <span className="window" aria-hidden="true">
                  <span className="reel" />
                  <span className="reel" />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="plank" />
        <p className="wrap hint" aria-live="polite">
          {plays
            ? `Now playing: ${tape.name}, ${year}.`
            : "Pick a tape to play it."}
        </p>
      </section>
    </header>
  );
}
