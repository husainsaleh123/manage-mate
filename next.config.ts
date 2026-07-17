import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  return {
    reactStrictMode: true,
    // Keep `next build` from overwriting the cache used by a running dev server.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-turbo" : ".next",
    turbopack: { root: process.cwd() },
  };
}
