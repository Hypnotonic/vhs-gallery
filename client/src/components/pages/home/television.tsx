"use client";

import { useEffect, useRef, useState } from "react";
import { createScenes, H, W, type Scene } from "./scenes";

export interface DemoTape {
  scene: Scene;
  date: string;
  /** What the tape counter starts from, in seconds. */
  start: number;
}

interface Props {
  tape: DemoTape;
  /** Grows every time a tape is put in, even the same one. */
  plays: number;
}

const two = (value: number) => String(Math.floor(value)).padStart(2, "0");

/** A television that plays a home video with an adjustable tape wear. */
export function Television({ tape, plays }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [wear, setWear] = useState(40);
  const settings = useRef({ wear });

  useEffect(() => {
    settings.current.wear = wear;
    canvas.current?.dispatchEvent(new Event("wear"));
  }, [wear]);

  useEffect(() => {
    if (!canvas.current) return;
    return playTape(canvas.current, tape, plays > 0, settings.current);
  }, [tape, plays]);

  return (
    <div className="tv">
      <div className="case">
        <div className="bezel">
          <div className="screen">
            <canvas
              ref={canvas}
              width={W}
              height={H}
              role="img"
              aria-label="A television playing a home video"
            />
          </div>
        </div>
        <div className="panel">
          <label htmlFor="wear">Tape wear</label>
          <input
            id="wear"
            type="range"
            min={0}
            max={100}
            value={wear}
            onChange={(event) => setWear(Number(event.target.value))}
          />
          <span className="led" />
        </div>
      </div>
    </div>
  );
}

function playTape(
  canvas: HTMLCanvasElement,
  tape: DemoTape,
  changed: boolean,
  settings: { wear: number },
) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const buffer = document.createElement("canvas");
  buffer.width = W;
  buffer.height = H;
  const out = canvas.getContext("2d");
  const g = buffer.getContext("2d", { willReadFrequently: true });
  if (!out || !g) return;
  const draw = createScenes(g)[tape.scene];
  const osdFont = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-vt323")
    .trim();

  let time = 0;
  let lostFor = changed && !calm ? 480 : 0;
  let visible = true;
  let last = 0;
  let frame = 0;

  /** What the recorder writes over the picture. */
  function writeCaptions(g: CanvasRenderingContext2D) {
    const s = tape.start + time;
    g.font = `24px ${osdFont || "VT323"}, Consolas, monospace`;
    g.textBaseline = "top";
    const put = (
      text: string,
      x: number,
      y: number,
      align: CanvasTextAlign,
    ) => {
      g.textAlign = align;
      g.strokeStyle = "rgba(0,0,0,.6)";
      g.lineWidth = 3;
      g.strokeText(text, x, y);
      g.fillStyle = "#F6F2E4";
      g.fillText(text, x, y);
    };
    put("PLAY", 22, 16, "left");
    g.beginPath();
    g.moveTo(68, 21);
    g.lineTo(68, 34);
    g.lineTo(78, 27.5);
    g.fill();
    const counter = `${two(s / 3600)}:${two((s / 60) % 60)}:${two(s % 60)}`;
    put(counter, W - 22, 16, "right");
    put(tape.date, 22, H - 40, "left");
  }

  /** Line jitter, colour bleed, noise and a rolling tracking band. */
  function wearDown(
    g: CanvasRenderingContext2D,
    out: CanvasRenderingContext2D,
    amount: number,
  ) {
    const from = g.getImageData(0, 0, W, H).data;
    const result = out.createImageData(W, H);
    const to = result.data;
    const bleed = Math.round(amount * 5);
    const noise = 8 + amount * 62;
    const band = (time * 34) % (H * 1.7);
    const lost = lostFor > 0;
    const lift = amount * 14;
    for (let y = 0; y < H; y++) {
      const distance = Math.abs(y - band);
      const inBand = distance < 11 ? 1 - distance / 11 : 0;
      let shift =
        Math.sin(y * 0.05 + time * 3) * amount * 1.6 +
        (Math.random() - 0.5) * amount * 2.4 +
        inBand * amount * 20;
      if (y > H - 7) shift += amount * 26 * Math.random();
      if (lost) shift += (Math.random() - 0.5) * 90;
      shift = Math.round(shift);
      const snowy = lost ? 0.55 : inBand * amount * 0.22;
      const at = (x: number) => (y * W + Math.min(W - 1, Math.max(0, x))) * 4;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (Math.random() < snowy) {
          to[i] = to[i + 1] = to[i + 2] = 70 + Math.random() * 185;
        } else {
          const grain = (Math.random() - 0.5) * noise;
          to[i] = from[at(x + shift - bleed)] + grain + lift;
          to[i + 1] = from[at(x + shift) + 1] + grain + lift * 0.6;
          to[i + 2] = from[at(x + shift + bleed) + 2] + grain + lift * 0.8;
        }
        to[i + 3] = 255;
      }
    }
    out.putImageData(result, 0, 0);
  }

  function render() {
    if (!g || !out) return;
    draw(time);
    writeCaptions(g);
    wearDown(g, out, settings.wear / 100);
  }
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    const passed = now - last;
    // About 24 frames a second, and none off the screen
    if (!visible || passed < 40) return;
    last = now;
    time += Math.min(passed, 100) / 1000;
    lostFor -= passed;
    render();
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  observer.observe(canvas);
  render();
  let stopped = false;
  if (calm) {
    canvas.addEventListener("wear", render);
    void document.fonts.ready.then(() => !stopped && render());
  } else {
    frame = requestAnimationFrame(loop);
  }
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    canvas.removeEventListener("wear", render);
  };
}
