import { writeFile } from "node:fs/promises";

import { SAMPLE_FLOORS } from "../src/lib/sample-house.ts";
import { SAMPLE_IMAGE } from "../src/lib/sample.ts";
import { SAMPLE_DRAWING } from "./eval/cases.ts";
import { draw } from "./eval/draw.ts";
import type { Drawing } from "./eval/draw.ts";

const PIXELS_PER_FOOT = 30;

async function save(src: string, drawing: Drawing): Promise<void> {
  await writeFile(`public${src}`, await draw(drawing));
  console.info(`Wrote public${src}`);
}

await save(SAMPLE_IMAGE.src, SAMPLE_DRAWING);
await Promise.all(
  SAMPLE_FLOORS.map(async ({ src, width, height, raw }) =>
    save(src, { plan: raw, width, height, walls: "solid", units: { name: "ft", pixelsPerUnit: PIXELS_PER_FOOT } }),
  ),
);
