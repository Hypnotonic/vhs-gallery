import { useEffect, useState } from "react";
import { explain } from "@/api/fetcher";

/** "Saved." for a few seconds, or what went wrong. */
export function useStatus() {
  const [status, setStatus] = useState({ text: "", bad: false });
  useEffect(() => {
    if (!status.text || status.bad) return;
    const timer = setTimeout(() => setStatus({ text: "", bad: false }), 4000);
    return () => clearTimeout(timer);
  }, [status]);
  return {
    node: (
      <span className={status.bad ? "bad" : "saved"} role="status">
        {status.text}
      </span>
    ),
    clear: () => setStatus({ text: "", bad: false }),
    done: (text: string) => setStatus({ text, bad: false }),
    fail: (error: unknown) => setStatus({ text: explain(error), bad: true }),
  };
}
