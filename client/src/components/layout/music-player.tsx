"use client";

import { useEffect, useRef } from "react";
import {
  currentSong,
  listenToSeek,
  nextSong,
  songTime,
  stopMusic,
  tick,
  usePlayer,
} from "@/stores/player";
import { useViewerPrefs } from "@/stores/viewer";
import { songUrl } from "@/utils/tapes";

/** The sound itself. Lives in the layout, so pages and dialogs come and go. */
export function MusicPlayer() {
  const id = usePlayer((state) => currentSong(state)?.id);
  const take = usePlayer((state) => state.take);
  const playing = usePlayer((state) => state.playing);
  const { music, volume } = useViewerPrefs();
  const player = useRef<{ audio: HTMLAudioElement; take: number }>(null);

  useEffect(() => {
    const audio = new Audio();
    const current = { audio, take: -1 };
    player.current = current;
    const isCurrent = () => current.take === usePlayer.getState().take;
    audio.addEventListener("ended", nextSong);
    audio.addEventListener("timeupdate", () => {
      if (isCurrent() && !audio.seeking) tick(current.take, audio.currentTime);
    });
    // A song that is not loaded yet will start from there by itself
    listenToSeek((time) => {
      if (isCurrent()) audio.currentTime = time;
    });
    return () => {
      listenToSeek();
      audio.pause();
      audio.removeAttribute("src");
      stopMusic();
    };
  }, []);

  const loud = volume / 100;
  const on = playing && music && !!id;
  useEffect(() => {
    if (!player.current) return;
    const { audio } = player.current;
    audio.volume = loud;
    if (on && id) {
      if (player.current.take !== take) {
        const time = songTime();
        player.current.take = take;
        audio.src = songUrl(id);
        audio.currentTime = time;
      }
      audio.play().catch(() => {});
      return;
    }
    if (audio.paused) return;
    // Fades out. Counts the steps, because phones may ignore the volume
    let step = 0;
    const timer = setInterval(() => {
      step++;
      audio.volume = loud * Math.max(0, 1 - step / 9);
      if (step < 9) return;
      clearInterval(timer);
      audio.pause();
    }, 40);
    return () => clearInterval(timer);
  }, [on, id, take, loud]);

  return null;
}
