import type { NextConfig } from "next";
// Importing env here validates it as soon as `next dev`, `next build` or `next start` boots.
import "./src/env";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  // cacheComponents stays off until the caching phase (see AGENTS.md).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
