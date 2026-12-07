import type { NextConfig } from "next";

const buildId =
  process.env.NEXT_PUBLIC_BUILD_ID ||
  `shumi-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Date.now().toString(36)}`;

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_BUILD_ID: buildId,
  },
  // Hide the floating Next.js / Turbopack "N" badge in dev.
  devIndicators: false,
  // Local-first: main tabs stay mounted client-side; warm deep-link RSC payloads.
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    staleTimes: {
      dynamic: 60,
      static: 300,
    },
    // Avoid the noisy Instant Insights "N" badge on every local-first tab route.
    instantInsights: {
      validationLevel: "manual-warning",
    },
  },
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "s4.anilist.co" },
      { protocol: "https", hostname: "cdn.cloudflare.steamstatic.com" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "thumb.wikimedia.org" },
    ],
  },
};

export default nextConfig;
