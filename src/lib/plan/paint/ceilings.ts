import { centroidOf } from "../geometry.ts";
import type { Room } from "../model.ts";
import type { PaintTarget } from "./coats.ts";

export function ceilingOf({ name, corners }: Room): PaintTarget {
  return { at: { ...centroidOf(corners), part: "ceiling" }, name: `${name} ceiling` };
}
