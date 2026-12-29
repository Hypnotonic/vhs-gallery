import { openPhoto, toJpeg } from "./photos";

/**
 * The photo the way the television shows it: faded colors, scanlines, dark
 * corners, grain and the captions of the recorder. `film` is how much of it.
 */
export async function recordScreen(
  photo: Blob,
  date: string,
  film: number,
): Promise<Blob> {
  const image = await openPhoto(photo);
  const { naturalWidth: w, naturalHeight: h } = image;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No canvas");
  context.drawImage(image, 0, 0);

  // Pixel by pixel, because Safari has no filters for a canvas
  const picture = context.getImageData(0, 0, w, h);
  const { data } = picture;
  const line = Math.max(1, Math.round(Math.max(w, h) / 1100));
  for (let y = 0; y < h; y++) {
    const dim = y % (line * 3) < line ? 1 - 0.18 * film : 1;
    for (let i = y * w * 4; i < (y + 1) * w * 4; i += 4) {
      const grey = data[i] * 0.21 + data[i + 1] * 0.72 + data[i + 2] * 0.07;
      const grain = (Math.random() - 0.5) * 14 * film;
      const tone = (value: number) =>
        ((grey + (value - grey) * (1 - 0.14 * film) - 128) * (1 + 0.05 * film) +
          128 +
          grain) *
        dim;
      data[i] = tone(data[i]) * (1 + 0.03 * film);
      data[i + 1] = tone(data[i + 1]);
      data[i + 2] = tone(data[i + 2]) * (1 - 0.06 * film);
    }
  }
  context.putImageData(picture, 0, 0);

  context.save();
  context.translate(w / 2, h / 2);
  context.scale(w / 2, h / 2);
  const corners = context.createRadialGradient(0, 0, 0.82, 0, 0, Math.SQRT2);
  corners.addColorStop(0, "rgba(0,0,0,0)");
  corners.addColorStop(1, `rgba(0,0,0,${0.5 * film})`);
  context.fillStyle = corners;
  context.fillRect(-1, -1, 2, 2);
  context.restore();

  const size = Math.round(Math.min(w, h) * 0.065);
  const family = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-vt323")
    .trim();
  const font = `${size}px ${family || "VT323"}, monospace`;
  await document.fonts.load(font).catch(() => {});
  context.font = font;
  context.fillStyle = "#f6f2e4";
  context.shadowColor = "rgba(0,0,0,.8)";
  context.shadowOffsetX = context.shadowOffsetY = Math.max(1, size / 16);
  const edge = Math.round(size * 0.9);
  context.textBaseline = "top";
  const word = "PLAY ";
  context.fillText(word, edge, edge);
  // The sign is drawn: not every device has it in a font
  const x = edge + context.measureText(word).width;
  context.beginPath();
  context.moveTo(x, edge + size * 0.2);
  context.lineTo(x + size * 0.5, edge + size * 0.48);
  context.lineTo(x, edge + size * 0.76);
  context.fill();
  context.textBaseline = "bottom";
  context.fillText(date, edge, h - edge);
  return toJpeg(canvas, 0.92);
}

const ENDINGS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** To the photos of a phone through its share sheet, elsewhere to downloads. */
export async function giveFile(blob: Blob, title: string): Promise<void> {
  const name = title.replace(/[\\/:*?"<>|]/g, " ").trim() || "Photo";
  const file = new File([blob], `${name}.${ENDINGS[blob.type] ?? "jpg"}`, {
    type: blob.type,
  });
  const phone = matchMedia("(pointer: coarse)").matches;
  if (phone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      // Took too long after the touch: an ordinary download will do
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
