import type { Opening, Wall } from "../model.ts";
import { pointOnWall } from "../walls.ts";
import type { PaintTarget } from "./coats.ts";

export function doorIn(wall: Wall, { from, to }: Opening, name: string): PaintTarget {
  return { at: { ...pointOnWall(wall, (from + to) / 2), part: "door" }, name };
}
