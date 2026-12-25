import { EntryLink } from "@/components/layout/entry-link";
import { NoSignal } from ".";

export function PageNotFound() {
  return (
    <NoSignal
      title="NO SIGNAL"
      text="There is no page at this address."
      code="Error 404"
      glow="#7F9CCB"
    >
      <EntryLink href="/" member="Back to the shelf">
        Back to start
      </EntryLink>
    </NoSignal>
  );
}
