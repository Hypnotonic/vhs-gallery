import { useEffect, useRef } from "react";

/** The hiss of the tape itself; `loud` is 0–1. */
export function useHiss(on: boolean, loud: number) {
  const air = useRef<{ context: AudioContext; gain: GainNode }>(null);

  useEffect(
    () => () => {
      void air.current?.context.close();
      air.current = null;
    },
    [],
  );
  useEffect(() => {
    if (on) air.current ??= createHiss();
    if (!air.current) return;
    const { context, gain } = air.current;
    if (on) void context.resume();
    gain.gain.setTargetAtTime(on ? 0.035 * loud : 0, context.currentTime, 0.12);
  }, [on, loud]);
}

function createHiss() {
  const context = new AudioContext();
  const length = context.sampleRate * 2;
  const noise = context.createBuffer(1, length, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = 2600;
  const gain = context.createGain();
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start();
  return { context, gain };
}
