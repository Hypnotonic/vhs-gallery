import type { Metadata } from "next";
import Timeline from "@/components/pages/timeline";

export const metadata: Metadata = { title: "Timeline" };

export default function Page() {
  return <Timeline />;
}
