import type { NextConfig } from "next";
// Importing env here validates it as soon as `next dev`, `next build` or `next start` boots.
import "./src/env";

const isDev = process.env.NODE_ENV === "development";

// Tells the browser what these pages may load. If someone ever got their own HTML into
// a page, it couldn't load a script from their server or send a form to it.
//
// 'unsafe-inline' is there because Next.js puts small scripts in the page. Avoiding it
// needs a new random "nonce" for every request. Development also needs eval and
// WebSockets, for fast refresh.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Nobody can show these pages inside theirs and trick people into clicking.
  { key: "X-Frame-Options", value: "DENY" },
  // The browser trusts the file type we send instead of guessing.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites see our domain, not the page. /manage and /invite send nothing at all.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/(.*)", headers: securityHeaders }],
  // Don't tell visitors which framework this is.
  poweredByHeader: false,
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
