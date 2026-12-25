import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The Dockerfile asks for a build that runs without node_modules
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  experimental: {
    // Uploads go through here: a photo is sent with its processed copy, and
    // by default everything after 10 MB is cut off
    proxyClientMaxBodySize: "60mb",
    proxyTimeout: 300_000,
  },
  /** The start page has one address. */
  async redirects() {
    return [{ source: "/home", destination: "/", permanent: false }];
  },
  /** The browser only talks to this site, so cookies need no CORS setup. */
  async rewrites() {
    const server = process.env.API_URL;
    if (!server) throw new Error("Set API_URL, see .env.example");
    return [{ source: "/api/:path*", destination: `${server}/:path*` }];
  },
};

export default nextConfig;
