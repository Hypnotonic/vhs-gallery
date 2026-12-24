"use client";

import { closeToast, useToast } from "@/stores/toast";

/** Shown on the page and, while the television is open, inside it. */
export function Toast() {
  const { text, undo } = useToast();
  if (!text) return null;
  return (
    <div className="toast">
      <span>{text}</span>
      {undo && (
        <button
          type="button"
          onClick={() => {
            closeToast();
            undo();
          }}
        >
          Undo
        </button>
      )}
    </div>
  );
}

export function Announcer() {
  const said = useToast((state) => state.said);
  return (
    <p className="sr" role="status">
      {said}
    </p>
  );
}
