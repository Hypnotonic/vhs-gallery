import type { ReactNode } from "react";
import type { Sleeve } from "@/api/generated/model";

/*
 * The narrow side of a box, 80 by 250, in flat inks like on real ones. The
 * color of the tape is --c. The label covers the middle, from 62 to 214, so
 * the picture is above it and the small print below.
 */
const C = "var(--c)";
const DARK = "color-mix(in srgb, var(--c) 40%, #17110f)";
const INK = "#1c1a17";
const CREAM = "#efe5cd";
const RAINBOW = ["#d8402a", "#ee8a3c", "#f3c13f", "#2ba59f", "#3f66b0"];

const box = (fill: string) => <path d="M0 0h80v250H0z" fill={fill} />;
const row = (y: number, h: number, fill = C) => (
  <path key={y} d={`M0 ${y}h80v${h}H0z`} fill={fill} />
);
const words = (y: number, size: number, text: string, fill: string) => (
  <text
    x="40"
    y={y}
    fill={fill}
    fontSize={size}
    fontWeight="700"
    textAnchor="middle"
    fontFamily="var(--mono)"
  >
    {text}
  </text>
);

/** The same dots every time, but without any order. */
const chance = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const NOISE = Array.from({ length: 420 }, (_, i) => {
  const x = Math.floor(chance(i) * 80);
  const y = Math.floor(chance(i + 500) * 125) * 2;
  return `M${x} ${y}h${1 + Math.floor(chance(i + 900) * 7)}v1.4H${x}z`;
}).join("");
/** Dots that grow towards the bottom, the way cheap printing fades. */
const DOTS = Array.from({ length: 32 * 11 }, (_, i) => {
  const line = Math.floor(i / 11);
  const r = Math.max(0, (line / 31) * 6.4 - 1.2);
  const x = (i % 11) * 8 + (line % 2) * 4;
  return `M${x - r} ${line * 8}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}).join("");

const ART: Record<Sleeve, ReactNode> = {
  /* no box: a black cassette with a paper label, for the list of boxes */
  Cassette: (
    <>
      {box("#26211e")}
      <path d="M9 10h62v230H9z" fill={CREAM} />
      <path d="M9 10h62v13H9z" fill={C} />
    </>
  ),
  /* a blank tape from the shop */
  Blank: (
    <>
      {box(INK)}
      {row(0, 44)}
      {words(29, 22, "E-180", INK)}
      {row(48, 3)}
      {row(54, 2)}
      {row(59, 1)}
      {row(222, 28)}
      {words(240, 11, "SP ◆ LP", INK)}
    </>
  ),
  /* stripes that get thinner on the way up */
  Stripes: (
    <>
      {box(INK)}
      {[
        [7, 1.5],
        [13, 3],
        [21, 5],
        [31, 7],
        [43, 10],
        [58, 160],
      ].map(([y, h]) => row(y, h))}
      {[
        [222, 8],
        [233, 5],
        [241, 3],
        [246, 1.5],
      ].map(([y, h]) => row(y, h))}
    </>
  ),
  /* the band that comes from below and turns away at the top */
  Rainbow: (
    <>
      {box(CREAM)}
      {RAINBOW.map((ink, i) => {
        const x = 5 + i * 8;
        return (
          <path
            key={ink}
            d={`M${x} 250V88A${84 - x} ${84 - x} 0 0 1 84 ${4 + x}`}
            fill="none"
            stroke={ink}
            strokeWidth="8.2"
          />
        );
      })}
      <path d="M52 250V88a32 32 0 0 1 32-32v194z" fill={C} />
    </>
  ),
  Sunset: (
    <>
      {box("#241333")}
      <path d="M0 0h80v20H0z" fill="#170c24" />
      <circle cx="40" cy="35" r="25" fill="#f6b73c" />
      <path d="M15 35a25 25 0 0 0 50 0z" fill="#ec5f5a" />
      {[
        [36, 2],
        [42, 3],
        [49, 4],
        [56, 5],
      ].map(([y, h]) => row(y, h, "#241333"))}
      {row(62, 152, DARK)}
      {row(212, 2)}
      <path
        d="M0 219h80M0 226h80M0 235h80M0 247h80M40 214v36M30 214L12 250M50 214l18 36M20 214l-22 24M60 214l22 24"
        stroke={C}
        strokeWidth="1.6"
      />
    </>
  ),
  /* the test picture of a television */
  Bars: (
    <>
      {box(C)}
      {[
        "#c9c3b4",
        "#d9c23a",
        "#37a9a6",
        "#4b9a44",
        "#b84a94",
        "#cc3a2b",
        "#3450a4",
      ].map((ink, i) => (
        <path key={ink} d={`M${(i * 80) / 7} 0h11.6v42h-11.6z`} fill={ink} />
      ))}
      {["#3450a4", INK, "#b84a94", INK, "#37a9a6", INK, "#c9c3b4"].map(
        (ink, i) => (
          <path key={i} d={`M${(i * 80) / 7} 42h11.6v8h-11.6z`} fill={ink} />
        ),
      )}
      {row(50, 12, INK)}
      {words(59.5, 8.5, "NO SIGNAL", CREAM)}
      {row(214, 36, INK)}
      {[0.16, 0.3, 0.45, 0.62, 0.8, 1].map((light, i) => (
        <path
          key={light}
          d={`M${10 + i * 10} 224h10v16H${10 + i * 10}z`}
          fill={CREAM}
          opacity={light}
        />
      ))}
    </>
  ),
  /* loose shapes, as on everything around 1989 */
  Shapes: (
    <>
      {box(CREAM)}
      <path d="M-4 0h52L-4 46z" fill={C} />
      <circle cx="61" cy="17" r="12" fill={INK} />
      <circle cx="61" cy="17" r="5" fill={CREAM} />
      <path
        d="M8 53l8-8 8 8 8-8 8 8 8-8 8 8 8-8 8 8"
        fill="none"
        stroke="#d8402a"
        strokeWidth="4"
      />
      <path d="M0 74h10v44H0zM70 96h10v60H70z" fill={C} />
      <path d="M0 134l12 14-12 14zM80 172l-12 14 12 14z" fill={INK} />
      <path d="M2 180h9M2 188h9M2 196h9M2 204h9" stroke={INK} strokeWidth="3" />
      <path d="M70 72h8M70 80h8" stroke="#2ba59f" strokeWidth="4" />
      <path d="M22 250a18 18 0 0 1 36 0z" fill="#f3c13f" />
      <path d="M0 222h20v28H0z" fill={INK} />
      <path d="M62 250l18-28v28z" fill={C} />
    </>
  ),
  /* a tape that has lost its track */
  Static: (
    <>
      {box("#201c1b")}
      <path d={NOISE} fill="#d9d2c4" opacity=".62" />
      {row(14, 9)}
      <path d="M12 23h68v4H12zM0 10h52v4H0z" fill={C} opacity=".7" />
      {row(34, 3, "#d9d2c4")}
      <path d="M0 40h60v6H0z" fill={C} opacity=".55" />
      {row(224, 12)}
      <path d="M0 236h44v4H0zM30 219h50v5H30z" fill={C} opacity=".7" />
    </>
  ),
  Fade: (
    <>
      {box(C)}
      <path d={DOTS} fill={INK} />
      {row(0, 60)}
      {row(214, 36, INK)}
      <path d="M10 12h60v3H10zM10 19h60v3H10z" fill={INK} />
      {words(45, 15, "HI-FI", INK)}
      {words(239, 11, "STEREO", CREAM)}
    </>
  ),
  /* from the video store, with its sticker and its code */
  Rental: (
    <>
      {box(C)}
      {row(0, 6, INK)}
      <path d="M6 13h68v40H6z" fill="#f3c13f" />
      <path d="M9 16h62v34H9z" fill="none" stroke={INK} strokeWidth="1.6" />
      {words(30, 11, "BE KIND", INK)}
      {words(44, 11.5, "REWIND", INK)}
      <path d="M8 220h64v24H8z" fill={CREAM} />
      <path
        d="M13 223v18M17 223v18M19.5 223v18M25 223v18M29 223v18M31.500 223v18M36 223v18M41 223v18M43.500 223v18M49 223v18M52 223v18M57 223v18M61 223v18M63.500 223v18M67 223v18"
        stroke={INK}
        strokeWidth="1.7"
      />
    </>
  ),
};

/** The printed side of a tape box. */
export function SleeveArt({ sleeve, end }: { sleeve: Sleeve; end?: boolean }) {
  return (
    <svg
      className={end ? "art end" : "art"}
      viewBox="0 0 80 250"
      preserveAspectRatio={end ? "xMidYMax slice" : "xMidYMin slice"}
      aria-hidden="true"
    >
      {ART[sleeve]}
    </svg>
  );
}

/**
 * The box of a tape on the shelf. On a phone the tapes lie and are longer, so
 * there the small print is drawn separately, at the other end.
 */
export function SpineArt({ sleeve }: { sleeve: Sleeve }) {
  if (sleeve === "Cassette") return null;
  return (
    <>
      <SleeveArt sleeve={sleeve} />
      <SleeveArt sleeve={sleeve} end />
    </>
  );
}
