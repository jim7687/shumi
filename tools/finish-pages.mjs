#!/usr/bin/env node
/**
 * After Next static export:
 * 1. Restore the SPA 404 redirect (Next overwrites public/404.html).
 * 2. Stamp the build id into out/sw.js so each deploy changes the worker
 *    bytes and Check for updates / registration.update() can see it.
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");

if (!existsSync(join(out, "index.html"))) {
  console.error("Missing out/ — run the Next export first");
  process.exit(1);
}

const spa404 = join(root, "public", "404.html");
if (!existsSync(spa404)) {
  console.error("Missing public/404.html");
  process.exit(1);
}
copyFileSync(spa404, join(out, "404.html"));
console.log("Restored SPA 404 redirect → out/404.html");

const buildId =
  process.env.NEXT_PUBLIC_BUILD_ID ||
  `shumi-local-${Date.now().toString(36)}`;
const swPath = join(out, "sw.js");
if (!existsSync(swPath)) {
  console.error("Missing out/sw.js");
  process.exit(1);
}
const marker = 'const BUILD = "__SHUMI_BUILD_ID__";';
const stamped = `const BUILD = ${JSON.stringify(buildId)};`;
const sw = readFileSync(swPath, "utf8");
if (!sw.includes(marker)) {
  console.error("out/sw.js is missing the BUILD placeholder");
  process.exit(1);
}
writeFileSync(swPath, sw.replace(marker, stamped));
console.log(`Stamped sw.js build id → ${buildId}`);
