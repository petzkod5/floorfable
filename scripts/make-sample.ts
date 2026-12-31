import { writeFile } from "node:fs/promises";

import { COLUMBIA_FLOORS } from "../src/lib/columbia/columbia.ts";
import { itemAt } from "../src/lib/item-at.ts";
import type { RawPlan } from "../src/lib/plan/schema.ts";
import { draw } from "./eval/draw.ts";
import type { Drawing } from "./eval/draw.ts";

const METERS_PER_FOOT = 0.3048;
const LETTERS_PER_WIDTH = 1 / 55;
const PLACES_CLEAR_OF_STAIRS = new Map([["Hall", { x: 840, y: 1090, width: 200 }]]);

async function save(name: string, drawing: Drawing): Promise<void> {
  await writeFile(`public/${name}.png`, await draw(drawing));
  console.info(`Wrote public/${name}.png`);
}

function pixelsPerFoot({ dimensions }: RawPlan): number {
  const { start, end, meters } = itemAt(dimensions, 0);
  return (Math.hypot(end.x - start.x, end.y - start.y) / meters) * METERS_PER_FOOT;
}

await Promise.all(
  COLUMBIA_FLOORS.map(async ({ picture, width, height, raw }) =>
    save(picture.builtIn, {
      plan: raw,
      width,
      height,
      walls: "solid",
      units: { name: "ft", pixelsPerUnit: pixelsPerFoot(raw) },
      letters: width * LETTERS_PER_WIDTH,
      labelPlaces: PLACES_CLEAR_OF_STAIRS,
    }),
  ),
);
