"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { Film } from "@/components/layout/film";

interface Props extends Omit<ComponentProps<"dialog">, "onClose" | "open"> {
  /** The id of the title inside. */
  labelledBy: string;
  onClose: () => void;
  /** Something is under way: Esc calls this instead, a click outside waits. */
  onInterrupt?: () => void;
}

/**
 * A paper insert above the page. It is open while it is rendered and closes
 * by Esc or by a click outside.
 */
export function Dialog({
  labelledBy,
  onClose,
  onInterrupt,
  children,
  ...rest
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOutside = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog?.open) dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      {...rest}
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        if (event.target !== ref.current || !onInterrupt) return;
        event.preventDefault();
        onInterrupt();
      }}
      onClose={() => {
        if (!ref.current?.open) onClose();
      }}
      // Selecting text and letting go outside does not close it
      onPointerDown={(event) => {
        pressedOutside.current = event.target === ref.current;
      }}
      onClick={(event) => {
        const outside = event.target === ref.current && pressedOutside.current;
        if (outside && !onInterrupt) onClose();
      }}
    >
      <div className="insert">
        <Film />
        {children}
      </div>
    </dialog>
  );
}
