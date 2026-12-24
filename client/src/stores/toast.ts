import { create } from "zustand";

interface ToastState {
  text: string;
  undo?: () => void;
  /** Read out by screen readers, not shown. */
  said: string;
}

export const useToast = create<ToastState>(() => ({ text: "", said: "" }));

let timer: ReturnType<typeof setTimeout> | undefined;

export function closeToast() {
  clearTimeout(timer);
  useToast.setState({ text: "", undo: undefined });
}

export function notify(text: string, undo?: () => void) {
  clearTimeout(timer);
  const said = undo ? `${text} Undo is available.` : text;
  useToast.setState({ text, undo, said });
  timer = setTimeout(closeToast, 10_000);
}

export const say = (said: string) => useToast.setState({ said });
