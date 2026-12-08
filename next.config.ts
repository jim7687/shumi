import type { NextConfig } from "next";

/** Static GitHub Pages export when GITHUB_PAGES=true (base path /shumi). */
const isGithubPages = process.env.GITHUB_PAGES === "true";
const basePath = isGithubPages ? "/shumi" : "";

const buildId =
  process.env.NEXT_PUBLIC_BUILD_ID ||
  `shumi-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Date.now().toString(36)}`;

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  assetPrefix: basePath || undefined,
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_BUILD_ID: buildId,
    NEXT_PUBLIC_BASE_PATH: basePath,
  },
  // Hide the floating Next.js / Turbopack "N" badge in dev.
  devIndicators: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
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
