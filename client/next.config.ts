import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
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
