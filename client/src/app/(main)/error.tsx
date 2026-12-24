"use client";

import { useQueryClient } from "@tanstack/react-query";
import { NoSignal } from "@/components/pages/no-signal";

export default function ErrorPage({ retry }: { retry: () => void }) {
  const client = useQueryClient();
  return (
    <NoSignal
      title="TAPE JAM"
      text="Something broke on our side. Try again in a minute."
      code="Error 500"
      glow="#E4432B"
    >
      <button
        className="eject"
        type="button"
        onClick={() => {
          // Forget the failed answers, or they would break the page again
          client.removeQueries();
          retry();
        }}
      >
        Try again
      </button>
    </NoSignal>
  );
}
