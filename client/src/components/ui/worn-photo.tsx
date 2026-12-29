import { useEffect, useRef, useState, type ComponentProps } from "react";
import type { Look } from "@/api/generated/model";
import { applyLook, openPhoto } from "@/utils/photos";

interface Props extends ComponentProps<"canvas"> {
  /** The clean photo: a file, or its address. */
  source: Blob | string | undefined;
  look: Look;
  wear: number;
}

/** A photo that follows the knob at once; smaller than the recorded one. */
export function WornPhoto({ source, look, wear, ...canvas }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  // Opened and made smaller once, so that the knob has little to redraw
  const [small, setSmall] = useState<{
    of: Blob | string;
    image: HTMLCanvasElement;
  }>();

  useEffect(() => {
    if (!source) return;
    let gone = false;
    openPhoto(source).then(
      (image) => {
        if (gone) return;
        setSmall({ of: source, image: applyLook(image, "Original", 800) });
      },
      () => {}, // The photo under it stays
    );
    return () => {
      gone = true;
    };
  }, [source]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !small || small.of !== source) return;
    const picture = applyLook(small.image, look, 800, wear);
    canvas.width = picture.width;
    canvas.height = picture.height;
    canvas.getContext("2d")?.drawImage(picture, 0, 0);
  }, [small, source, look, wear]);

  return <canvas {...canvas} ref={ref} />;
}
