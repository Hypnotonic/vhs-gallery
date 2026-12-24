import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

const SCREEN = 1800;
const THUMB = 480;

/** Only what browsers show; told by the first bytes, not by the file name. */
export function imageType(data: Buffer): string | null {
  if (data.length < 12) return null;
  if (data.readUIntBE(0, 3) === 0xffd8ff) return 'image/jpeg';
  if (data.readUInt32BE(0) === 0x89504e47) return 'image/png';
  if (
    data.toString('latin1', 0, 4) === 'RIFF' &&
    data.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * What the site shows instead of the original: upright, small enough and
 * without the place where the photo was taken.
 */
export async function versions(original: Buffer, look?: Buffer) {
  const scale = (data: Buffer, side: number, quality: number) =>
    sharp(data)
      .rotate()
      .resize(side, side, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
  try {
    const [clean, view, thumb] = await Promise.all([
      scale(original, SCREEN, 86),
      look ? scale(look, SCREEN, 90) : null,
      scale(look ?? original, THUMB, 78),
    ]);
    return { clean, view, thumb };
  } catch {
    throw new BadRequestException('This photo does not open.');
  }
}
