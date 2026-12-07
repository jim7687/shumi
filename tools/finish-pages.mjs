#!/usr/bin/env node
/**
 * Next static export overwrites public/404.html with its App Router not-found
 * page. GitHub Pages needs the tiny SPA redirect so deep links (e.g.
 * /shumi/settings/) bounce back through index and client routing.
 */
import { copyFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "public", "404.html");
const dest = join(root, "out", "404.html");

if (!existsSync(src)) {
  console.error("Missing public/404.html");
  process.exit(1);
}
if (!existsSync(join(root, "out", "index.html"))) {
  console.error("Missing out/ — run the Next export first");
  process.exit(1);
}

copyFileSync(src, dest);
console.log("Restored SPA 404 redirect → out/404.html");
