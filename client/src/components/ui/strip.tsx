"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  label: string;
  photos: { id: string; picture: ReactNode }[];
  current: number;
  onPick: (index: number) => void;
}

/** A strip of film with small photos; the current one stays in the middle. */
export function Strip({ label, photos, current, onPick }: Props) {
  const ref = useRef<HTMLUListElement>(null);

  useEffect(() => {
    // Scrolls the strip only, never the page
    const list = ref.current;
    const item = list?.children[current];
    if (!list || !(item instanceof HTMLElement)) return;
    list.scrollLeft =
      item.offsetLeft -
      list.offsetLeft -
      (list.clientWidth - item.offsetWidth) / 2;
  }, [current, photos.length]);

  return (
    <ul className="strip" ref={ref} aria-label={label}>
      {photos.map((photo, index) => (
        <li key={photo.id}>
          <button
            type="button"
            aria-label={`Photo ${index + 1}`}
            aria-pressed={index === current}
            onClick={() => onPick(index)}
          >
            {photo.picture}
          </button>
        </li>
      ))}
    </ul>
  );
}
