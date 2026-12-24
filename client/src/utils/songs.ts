const MAX_MB = 15;
const PEAKS = 109;
const TYPES: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  ogg: "audio/ogg",
  wav: "audio/wav",
  flac: "audio/flac",
};
export const SONG_RULE = `We take MP3 and M4A songs up to ${MAX_MB} MB.`;

const extension = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";

export const isMusic = (file: File) =>
  file.type.startsWith("audio/") || extension(file.name) in TYPES;

/** Opens a song: how long it is and how loud over its length. */
export async function readSong(file: File) {
  if (file.size > MAX_MB * 1024 * 1024) {
    throw new Error(`larger than ${MAX_MB} MB`);
  }
  let sound: AudioBuffer;
  try {
    // A low sample rate is plenty for the picture of the sound
    const context = new OfflineAudioContext(1, 1, 8000);
    sound = await context.decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new Error("doesn’t open as music");
  }
  const data = sound.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / PEAKS));
  const peaks = Array.from({ length: PEAKS }, (_, i) => {
    let peak = 0;
    const end = Math.min(data.length, (i + 1) * step);
    for (let k = i * step; k < end; k += 4) {
      peak = Math.max(peak, Math.abs(data[k]));
    }
    return Math.round(Math.min(1, peak) * 1000) / 1000;
  });
  // Some systems do not know the type of a song, but the server needs it
  const type = file.type.startsWith("audio/")
    ? file.type
    : TYPES[extension(file.name)];
  return {
    file: new File([file], file.name, { type }),
    name: file.name.replace(/\.[^.]+$/, "").slice(0, 200) || "Song",
    duration: sound.duration,
    peaks: JSON.stringify(peaks),
  };
}
