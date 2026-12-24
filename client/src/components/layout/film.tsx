"use client";

import { useEffect } from "react";
import { drawNoise } from "@/utils/noise";

/** Scanlines and drifting grain over whatever is under them. */
export function Film() {
  return (
    <>
      <div className="scan" />
      <div className="grain" />
    </>
  );
}

/** The film over the whole site; it also draws the noise for the others. */
export function PageFilm() {
  useEffect(() => {
    document.documentElement.style.setProperty("--noise", drawNoise());
  }, []);
  return <Film />;
}
