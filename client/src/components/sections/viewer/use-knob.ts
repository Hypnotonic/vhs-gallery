import { useRef, useState } from "react";
import type { PhotoDto } from "@/api/generated/model";
import { useTapes } from "@/hooks/use-tapes";
import { USUAL_WEAR } from "@/utils/photos";

const REST_MS = 350;

/** The wear of the photo on the screen; saved when the knob comes to rest. */
export function useKnob(photo: PhotoDto | undefined) {
  const { wearPhoto } = useTapes();
  const [turned, setTurned] = useState<{ id: string; wear: number }>();
  const waiting = useRef<{ id: string; wear: number; timer: number }>(null);

  function save() {
    if (!waiting.current) return;
    const { id, wear, timer } = waiting.current;
    clearTimeout(timer);
    waiting.current = null;
    wearPhoto(id, wear);
  }
  function turn(wear: number) {
    if (!photo) return;
    // The next photo does not take the change of the last one away
    if (waiting.current?.id === photo.id) clearTimeout(waiting.current.timer);
    else save();
    const timer = window.setTimeout(save, REST_MS);
    waiting.current = { id: photo.id, wear, timer };
    setTurned({ id: photo.id, wear });
  }

  const wear = turned?.id === photo?.id ? turned?.wear : undefined;
  return { wear: wear ?? photo?.wear ?? USUAL_WEAR, turn, turned };
}
