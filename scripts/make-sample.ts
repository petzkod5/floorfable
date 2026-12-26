import { writeFile } from "node:fs/promises";

import { addressOf } from "../src/lib/picture.ts";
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
  SAMPLE_FLOORS.map(async ({ picture, width, height, raw }) =>
    save(addressOf(picture), {
      plan: raw,
      width,
      height,
      walls: "solid",
      units: { name: "ft", pixelsPerUnit: PIXELS_PER_FOOT },
    }),
  ),
);
