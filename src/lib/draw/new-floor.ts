import type { HomeFloor } from "../home/home.ts";
import { buildPlan } from "../plan/build.ts";
import type { Spot } from "../plan/geometry.ts";
import type { Fixed } from "../plan/saved-plan.ts";
import { toSavedPlan } from "./sketch.ts";
import type { Sketch } from "./sketch.ts";

type Label = Pick<HomeFloor, "name" | "storey"> & { place: Spot };

const METERS_PER_UNIT = 0.01;
const SIDE = 1000;

export function floorFromSketch(sketch: Sketch, { name, storey, place }: Label): HomeFloor {
  const fixed: Fixed = {
    center: { x: 0, y: 0 },
    metersPerPixel: METERS_PER_UNIT,
    source: "measured",
    place,
    isRedrawn: true,
  };
  const raw = toSavedPlan(sketch, fixed, []);
  const picture = { drawn: crypto.randomUUID() };
  return { name, storey, picture, width: SIDE, height: SIDE, raw, plan: buildPlan(raw), arrangement: null };
}
