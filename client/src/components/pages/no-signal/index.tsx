"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  title: string;
  text: string;
  code: string;
  glow: string;
  /** The key that leads out of here. */
  children: ReactNode;
}

/** A television that shows only snow. */
export function NoSignal({ title, text, code, glow, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    const { width, height } = context.canvas;
    const picture = context.createImageData(width, height);
    const draw = () => {
      for (let i = 0; i < picture.data.length; i += 4) {
        picture.data.fill(24 + Math.random() * 105, i, i + 3);
        picture.data[i + 3] = 255;
      }
      context.putImageData(picture, 0, 0);
    };
    draw();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(draw, 70);
    return () => clearInterval(timer);
  }, []);

  return (
    <main className="no-signal" style={{ "--glow": glow }}>
      <div className="glow" />
      <div className="tv">
        <div className="screen">
          <canvas ref={canvas} width={200} height={150} aria-hidden="true" />
          <div className="msg">
            <h1>{title}</h1>
            <p>{text}</p>
          </div>
        </div>
        <div className="keys">
          <h2>{code}</h2>
          {children}
        </div>
      </div>
    </main>
  );
}
