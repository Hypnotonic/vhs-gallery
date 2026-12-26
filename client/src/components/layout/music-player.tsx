"use client";

import { useEffect, useRef } from "react";
import {
  currentSong,
  listenToSeek,
  nextSong,
  pauseMusic,
  songTime,
  stopMusic,
  tick,
  usePlayer,
} from "@/stores/player";
import { useSongFile } from "@/hooks/use-file";
import { notify } from "@/stores/toast";
import { useViewerPrefs } from "@/stores/viewer";

/** The sound itself. Lives in the layout, so pages and dialogs come and go. */
export function MusicPlayer() {
  const { src, missing } = useSongFile(usePlayer(currentSong));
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
  const on = playing && music && !!src;
  const absent = playing && music && missing;
  useEffect(() => {
    if (!absent) return;
    pauseMusic();
    notify("This music is kept on another device.");
  }, [absent]);
  useEffect(() => {
    if (!player.current) return;
    const { audio } = player.current;
    audio.volume = loud;
    if (on && src) {
      if (player.current.take !== take) {
        const time = songTime();
        player.current.take = take;
        audio.src = src;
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
  }, [on, src, take, loud]);

  return null;
}
