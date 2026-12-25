import type { Metadata } from "next";
import { MainNav } from "@/components/layout/main-nav";
import { PageNotFound } from "@/components/pages/no-signal/not-found";
import "@/styles/app";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="app">
      <MainNav />
      <PageNotFound />
    </div>
  );
}
