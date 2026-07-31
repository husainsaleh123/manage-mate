import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  return {
    reactStrictMode: true,
    // Logos are submitted as base64 data URLs. A 2 MB image expands to roughly
    // 2.7 MB during encoding, so allow enough room for the image and form data.
    experimental: {
      serverActions: {
        bodySizeLimit: "4mb",
      },
    },
    // Keep `next build` from overwriting the cache used by a running dev server.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-turbo" : ".next",
    turbopack: { root: process.cwd() },
  };
}
