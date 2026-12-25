const MONTHS = "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ");

/** "1994-08-14" → "AUG 14 1994", as a camcorder writes it. */
export function stamp(date: string) {
  const [year, month, day] = date.split("-");
  return `${MONTHS[Number(month) - 1]} ${day} ${year}`;
}

export const yearOf = (date: string) => date.split("-")[0];

export const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

const two = (value: number) => String(value).padStart(2, "0");

/** The third of twelve → "03/12" */
export const counter = (index: number, count: number) =>
  `${two(index + 1)}/${two(count)}`;

/** Seconds → "3:07" */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${two(Math.floor(seconds % 60))}`;

export function today() {
  const now = new Date();
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** The distance between two tapes on the timeline. */
export function apart(from: string, to: string) {
  const months = (date: string) => {
    const [year, month] = date.split("-").map(Number);
    return year * 12 + month;
  };
  const distance = months(to) - months(from);
  if (distance < 1) return "the same month";
  if (distance < 24) return `${plural(distance, "month")} later`;
  return `${Math.round(distance / 12)} years later`;
}

export function playlistText(songs: { name: string; duration: number }[]) {
  const total = clock(songs.reduce((sum, song) => sum + song.duration, 0));
  return songs.length === 1
    ? `${songs[0].name}, ${total}`
    : `${songs.length} songs, ${total}`;
}

/** "Skipped a.txt: not a photo." or one line for many files. */
export function skipped(failed: string[], rule: string) {
  if (!failed.length) return "";
  return failed.length > 3
    ? `Skipped ${failed.length} files. ${rule}`
    : `Skipped ${failed.map((text) => text.replace(/\.$/, "")).join("; ")}.`;
}

export const GB = 1024 ** 3;
/** 1.25 GB → "1.3 GB", 5 MB → "5 MB" */
export const size = (bytes: number) =>
  bytes >= GB / 10 || bytes === 0
    ? `${Number((bytes / GB).toFixed(1))} GB`
    : `${Math.max(1, Math.round(bytes / 1024 ** 2))} MB`;
