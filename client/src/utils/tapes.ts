import type { Genre, Look, TapeDto } from "@/api/generated/model";

export const GENRES: Genre[] = ["Family", "Trip", "Party", "Home", "Random"];

export const COLORS = {
  Orange: "#F0954D",
  Teal: "#2BAFAA",
  Red: "#E4432B",
  Yellow: "#F5C542",
  Blue: "#7F9CCB",
} as const;

export const LOOKS: Record<Look, string> = {
  Original: "Original",
  HomeVideo: "Home video",
  WornTape: "Worn tape",
};

export const MAX_SONGS = 30;

export type PhotoVersion = "original" | "view" | "clean" | "thumb";
export const photoUrl = (id: string, version: PhotoVersion) =>
  `/api/photos/${id}/${version}`;
export const songUrl = (id: string) => `/api/songs/${id}`;

/** About half of the tapes live in a printed sleeve, always the same ones. */
export const hasSleeve = (tape: TapeDto) =>
  parseInt(tape.id.slice(-1), 16) % 2 === 0;

export const newestFirst = (tapes: TapeDto[]) =>
  [...tapes].sort((a, b) => b.date.localeCompare(a.date));

/** Takes an item out of a list and puts it at another place. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** The same photo at another place, maybe on another tape. */
export function movePhoto(
  tapes: TapeDto[],
  photoId: string,
  tapeId: string,
  position: number,
): TapeDto[] {
  const photo = tapes
    .flatMap((tape) => tape.photos)
    .find((item) => item.id === photoId);
  if (!photo) return tapes;
  return tapes.map((tape) => {
    const photos = tape.photos.filter((item) => item !== photo);
    if (tape.id === tapeId) photos.splice(position, 0, photo);
    return { ...tape, photos };
  });
}
