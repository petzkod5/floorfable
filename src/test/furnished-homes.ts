import { CASES } from "../../scripts/eval/cases.ts";
import { distanceToBox, footprint } from "../lib/plan/box.ts";
import { buildPlan } from "../lib/plan/build.ts";
import type { Piece } from "../lib/plan/furniture/catalog.ts";
import { furnish } from "../lib/plan/furniture/furnish.ts";
import type { Plan } from "../lib/plan/model.ts";
import type { Point } from "../lib/plan/path.ts";
import { surroundingsOf } from "../lib/plan/surroundings.ts";
import type { Surroundings } from "../lib/plan/surroundings.ts";
import { samplePlan } from "../lib/sample.ts";
import { roomWithoutDoor } from "./turned-homes.ts";

export type FurnishedHome = { name: string; plan: Plan; pieces: Piece[]; surroundings: Surroundings };

export const EVAL_HOMES = [...CASES].map(([name, { plan }]) => furnishHome(name, buildPlan(plan)));
export const SAMPLE_HOME = furnishHome("the sample", buildPlan(samplePlan));
export const WARDROBE_BEDROOM = furnishHome("a bedroom without a door", roomWithoutDoor("bedroom", [4, 3.5]));

function furnishHome(name: string, plan: Plan): FurnishedHome {
  const pieces = furnish(plan);
  return { name, plan, pieces, surroundings: surroundingsOf(plan, pieces) };
}

export function gapToPiece({ x, y, z }: Point, piece: Piece): number {
  return Math.hypot(Math.max(y - piece.height, 0), distanceToBox({ x, z }, footprint(piece)));
}
