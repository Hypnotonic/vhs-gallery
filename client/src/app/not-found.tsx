import type { Metadata } from "next";
import { EntryLink } from "@/components/layout/entry-link";
import { MainNav } from "@/components/layout/main-nav";
import { NoSignal } from "@/components/pages/no-signal";
import "@/styles/app";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="app">
      <MainNav />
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
    </div>
  );
}
