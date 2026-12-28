import pages from "./data/pages.json";
import type { NextConfig } from "next";
const config: NextConfig = {
  turbopack: { root: process.cwd() },
  devIndicators: false,
  async redirects() {
    return [
      ...pages.map((p) => ({
        source: "/" + p.file,
        destination: p.route,
        permanent: true,
      })),
      {
        source: "/book/preview.html",
        destination: "/social/0.png",
        permanent: true,
      },
      { source: "/favicon.ico", destination: "/icon.svg", permanent: true },
      { source: "/index", destination: "/", permanent: true },
      ...["sources", "benchmarks"].map((x) => ({
        source: "/" + x + "/index",
        destination: "/" + x,
        permanent: true,
      })),
    ];
  },
};
export default config;
