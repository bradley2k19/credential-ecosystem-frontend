/**
 * First Load JS per public route, for the bundle budget in docs/ui-redesign-brief.md (section 9).
 *
 * Next 16 no longer prints "First Load JS" in the build output, so this measures the same thing from a running
 * production server: every script the server-rendered HTML of a route asks for, gzipped, without the legacy
 * polyfills (`nomodule`), which current browsers never download. Chunks loaded later with next/dynamic or import()
 * are not part of First Load JS and are not counted.
 *
 * Usage: npm run build, then npm start, then: node scripts/bundle-size.mjs [baseUrl]
 */
import { gzipSync } from "node:zlib";

const baseUrl = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const routes = [
  ["/", "/"],
  ["/login", "/login"],
  ["/register/institution", "/register/institution"],
  ["/register/employer", "/register/employer"],
  ["/verify", "/verify"],
  ["/verify/[certificateUid]", "/verify/3f2b8c1e-5a6d-4e7f-9a0b-1c2d3e4f5a6b"],
];

const sizes = new Map();
async function gzipSize(path) {
  if (!sizes.has(path)) {
    const response = await fetch(`${baseUrl}${path}`);
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    sizes.set(path, gzipSync(Buffer.from(await response.arrayBuffer())).length);
  }
  return sizes.get(path);
}

console.log("| Route | First Load JS (gzip) | Scripts |\n| --- | ---: | ---: |");
for (const [label, path] of routes) {
  const html = await (await fetch(`${baseUrl}${path}`)).text();
  const scripts = new Set();
  for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) {
    const src = /\bsrc="([^"]+)"/.exec(tag)?.[1];
    if (src?.includes("/_next/static/") && !/\bnomodule\b/i.test(tag)) scripts.add(src);
  }
  let total = 0;
  for (const src of scripts) total += await gzipSize(src);
  console.log(`| \`${label}\` | ${(total / 1000).toFixed(1)} kB | ${scripts.size} |`);
}
