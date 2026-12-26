import type { MetadataRoute } from "next";

/** Lets a phone put the site on its home screen, like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VHS Gallery",
    short_name: "VHS Gallery",
    description: "Your photos deserve better than a folder.",
    start_url: "/shelf",
    display: "standalone",
    background_color: "#1b1310",
    theme_color: "#1b1310",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
