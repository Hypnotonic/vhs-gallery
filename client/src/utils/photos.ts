import type { Look } from "@/api/generated/model";

const MAX_MB = 25;
/** The longer side of what the site shows; the same as on the server. */
const SCREEN = 1800;
const THUMB = 480;
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";
export const PHOTO_RULE = `We take JPG, PNG and WebP photos up to ${MAX_MB} MB.`;

/** A photo that waits to be recorded. */
export interface NewPhoto {
  file: File;
  thumb: string;
  look: Look;
}

export async function openPhoto(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function readPhotos(files: File[], look: Look) {
  const photos: NewPhoto[] = [];
  const failed: string[] = [];
  for (const file of files) {
    if (file.size > MAX_MB * 1024 * 1024) {
      failed.push(`${file.name}: larger than ${MAX_MB} MB`);
      continue;
    }
    try {
      if (!PHOTO_TYPES.split(",").includes(file.type)) throw new Error();
      const thumb = applyLook(await openPhoto(file), "Original", 200);
      photos.push({ file, thumb: thumb.toDataURL("image/jpeg"), look });
    } catch {
      failed.push(`${file.name}: not a JPG, PNG or WebP photo`);
    }
  }
  return { photos, failed };
}

/** The photo with its look as a file, or nothing if the original will do. */
export async function stylePhoto({ file, look }: NewPhoto) {
  if (look === "Original") return undefined;
  return toJpeg(applyLook(await openPhoto(file), look, SCREEN), 0.9);
}

export const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Empty photo"))),
      "image/jpeg",
      quality,
    ),
  );

/** What the server makes of an upload, for photos that stay on the device. */
export async function makeVersions(original: Blob, styled?: Blob) {
  const scale = async (photo: Blob, side: number, quality: number) =>
    toJpeg(applyLook(await openPhoto(photo), "Original", side), quality);
  return {
    original,
    clean: await scale(original, SCREEN, 0.88),
    thumb: await scale(styled ?? original, THUMB, 0.8),
    ...(styled ? { view: styled } : {}),
  };
}

/**
 * The same damage as on the landing page: colour bleed, line jitter, noise
 * and a lost tracking band. `max` is the longer side of the result.
 */
export function applyLook(
  image: HTMLImageElement,
  look: Look,
  max: number,
): HTMLCanvasElement {
  const scale = Math.min(
    1,
    max / Math.max(image.naturalWidth, image.naturalHeight),
  );
  const w = Math.max(1, Math.round(image.naturalWidth * scale));
  const h = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No canvas");
  context.drawImage(image, 0, 0, w, h);
  if (look === "Original") return canvas;

  const worn = look === "WornTape";
  const s = Math.max(w, h) / 640;
  const from = context.getImageData(0, 0, w, h).data;
  const result = context.createImageData(w, h);
  const to = result.data;
  const bleed = Math.round((worn ? 5 : 2.2) * s);
  const noise = worn ? 42 : 18;
  const jitter = worn ? 2.6 : 0.5;
  const lift = worn ? 20 : 9;
  const fade = worn ? 0.3 : 0.14;
  const cell = Math.max(1, Math.round(1.6 * s));
  const line = Math.max(1, Math.round(s));
  const band = h * 0.74;
  let wobble = 0;

  for (let y = 0; y < h; y++) {
    if (y % line === 0) wobble = (Math.random() - 0.5) * jitter;
    const distance = Math.abs(y - band) / (11 * s);
    const lost = worn && distance < 1 ? 1 - distance : 0;
    let shift = (Math.sin((y / s) * 0.05) * jitter + wobble + lost * 24) * s;
    if (worn && y > h - 6 * s) shift += 26 * s;
    shift = Math.round(shift);
    const dim = y % (line * 3) < line ? 0.9 : 1;
    const at = (x: number) => (y * w + Math.min(w - 1, Math.max(0, x))) * 4;
    let grain = 0;
    let snowy = false;

    for (let x = 0; x < w; x++) {
      if (x % cell === 0) {
        grain = (Math.random() - 0.5) * noise;
        snowy = Math.random() < lost * 0.3;
      }
      const i = (y * w + x) * 4;
      if (snowy) {
        to[i] = to[i + 1] = to[i + 2] = 190 + grain;
      } else {
        const r = from[at(x + shift - bleed)];
        const g = from[at(x + shift) + 1];
        const b = from[at(x + shift + bleed) + 2];
        const grey = r * 0.3 + g * 0.59 + b * 0.11;
        to[i] = ((r + (grey - r) * fade) * 1.04 + lift + grain) * dim;
        to[i + 1] = (g + (grey - g) * fade + lift * 0.7 + grain) * dim;
        to[i + 2] = ((b + (grey - b) * fade) * 0.94 + lift * 0.8 + grain) * dim;
      }
      to[i + 3] = 255;
    }
  }
  context.putImageData(result, 0, 0);
  return canvas;
}
