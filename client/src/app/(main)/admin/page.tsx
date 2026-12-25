import type { Metadata } from "next";
import Admin from "@/components/pages/admin";

export const metadata: Metadata = { title: "Members" };

export default function Page() {
  return <Admin />;
}
