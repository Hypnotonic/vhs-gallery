/** One small tile of static, reused by the grain and the lost signal. */
export function drawNoise() {
  const size = 180;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return "none";
  const tile = context.createImageData(size, size);
  for (let i = 0; i < tile.data.length; i += 4) {
    tile.data.fill(Math.random() * 255, i, i + 3);
    tile.data[i + 3] = 255;
  }
  context.putImageData(tile, 0, 0);
  return `url(${canvas.toDataURL()})`;
}
