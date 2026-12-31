import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { z } from "zod";

const PAGE = "/(studio)/page";
const ENTRY = "[project]/src/app/(studio)/page";
const MANIFEST = ".next/server/app/(studio)/page_client-reference-manifest.js";
const MADE_OF_THREE = /WebGPURenderer|BufferGeometry/u;

const filesSchema = z.object({ [ENTRY]: z.array(z.string()).min(1) });
const manifestSchema = z.object({ [PAGE]: z.object({ entryJSFiles: filesSchema }) });

async function listFirstFiles(): Promise<string[]> {
  await import(pathToFileURL(MANIFEST).href);
  const manifest = manifestSchema.parse(Reflect.get(globalThis, "__RSC_MANIFEST"));
  return manifest[PAGE].entryJSFiles[ENTRY];
}

const files = await listFirstFiles();
const heavy = files.filter((file) => MADE_OF_THREE.test(readFileSync(path.join(".next", file), "utf8")));
if (heavy.length > 0) {
  console.error(`The studio loads three.js before it's needed, in ${heavy.join(", ")}.
Look for an import that leads from src/components/studio to three or @react-three without going through lazy-stage.ts.`);
  process.exitCode = 1;
} else {
  console.info(`None of the ${files.length} files the studio loads first has three.js in it.`);
}
