import type { Metadata } from "next";
import { Suspense } from "react";
import Shelf from "@/components/pages/shelf";

export const metadata: Metadata = { title: "Your shelf" };

export default function Page() {
  // The address (?tape=…) is known only in the browser
  return (
    <Suspense>
      <Shelf />
    </Suspense>
  );
}
