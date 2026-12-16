
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",

    allowedDevOrigins: ["192.168.1.42"],
    devIndicators: false,

    images: {
      formats: ["image/avif", "image/webp"],
    },
  };
}
