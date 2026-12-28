import type {
  Genre,
  Look,
  PhotoDto,
  Sleeve,
  TapeDto,
} from "@/api/generated/model";

export const GENRES: Genre[] = ["Family", "Trip", "Party", "Home", "Other"];

export const COLORS = {
  Orange: "#F0954D",
  Teal: "#2BAFAA",
  Red: "#E4432B",
  Yellow: "#F5C542",
  Magenta: "#D23C77",
  Violet: "#7A4FA3",
  Cobalt: "#2F56A6",
  Sky: "#7F9CCB",
  Green: "#5E9A48",
  Grey: "#8C8478",
} as const;

/** The first one is a bare cassette, the others are printed boxes. */
export const SLEEVES: Sleeve[] = [
  "Cassette",
  "Rainbow",
  "Stripes",
  "Sunset",
  "Rental",
  "Bars",
  "Shapes",
  "Blank",
  "Static",
  "Fade",
];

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

/** What there is least of among the used ones, so that tapes differ. */
export function leastUsed<T>(options: T[], used: T[]): T {
  const count = (option: T) => used.filter((item) => item === option).length;
  return options.reduce((best, option) =>
    count(option) < count(best) ? option : best,
  );
}

/** A photo without a date of its own has the date of its tape. */
export const dateOf = (photo: PhotoDto, tape: TapeDto) =>
  photo.date ?? tape.date;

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
