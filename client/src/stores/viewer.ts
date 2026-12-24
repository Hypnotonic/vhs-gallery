import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Music, tape hiss and the clean photo are three separate switches. */
export interface ViewerPrefs {
  music: boolean;
  hiss: boolean;
  /** 0–100 */
  volume: number;
  /** Without the VHS effects; lasts until the page is reloaded. */
  clean: boolean;
}

export const useViewerPrefs = create<ViewerPrefs>()(
  persist(
    (): ViewerPrefs => ({ music: true, hiss: false, volume: 70, clean: false }),
    {
      name: "vhs-sound",
      partialize: ({ music, hiss, volume }) => ({ music, hiss, volume }),
    },
  ),
);
