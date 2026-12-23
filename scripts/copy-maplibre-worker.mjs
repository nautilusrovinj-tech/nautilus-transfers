// Copies MapLibre's tile worker into public/ so the live map can load it
// from our own domain. Next.js does not bundle this file by itself
// (without it the map shows only the background colour, no streets).
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve("maplibre-gl/package.json"));
const src = join(pkgDir, "dist", "maplibre-gl-worker.mjs");
const outDir = join(process.cwd(), "public", "maplibre");

mkdirSync(outDir, { recursive: true });
copyFileSync(src, join(outDir, "maplibre-gl-worker.js"));
console.log("Copied MapLibre worker to public/maplibre/");
