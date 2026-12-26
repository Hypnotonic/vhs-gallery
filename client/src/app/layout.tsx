import type { Metadata, Viewport } from "next";
import {
  Bebas_Neue,
  Permanent_Marker,
  Space_Mono,
  VT323,
} from "next/font/google";
import { PageFilm } from "@/components/layout/film";
import Providers from "@/providers";
import "./globals.css";

const display = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas-neue",
});
const mono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-space-mono",
  // Arrows and signs come from the next font in the list, as in the design
  adjustFontFallback: false,
});
const hand = Permanent_Marker({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-permanent-marker",
});
const osd = VT323({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-vt323",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: { default: "VHS Gallery", template: "%s — VHS Gallery" },
  description: "Your photos deserve better than a folder.",
  appleWebApp: { title: "VHS Gallery", statusBarStyle: "black" },
  icons: { apple: "/icon-180.png" },
};

export const viewport: Viewport = {
  themeColor: "#1b1310",
  // Up to the edges of a phone; the styles keep clear of its corners
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={[display, mono, hand, osd].map((f) => f.variable).join(" ")}
    >
      {/* Browser extensions add their own attributes to the body */}
      <body suppressHydrationWarning>
        <PageFilm />
        <div className="stripe" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
