import { useMemo } from "react";
import { Shape, Vector2 } from "three";

import { cutOut } from "../../lib/house/cut.ts";
import { joinSeams } from "../../lib/house/join-seams.ts";
import type { Spot } from "../../lib/plan/geometry.ts";

const WHOLE: Spot[][] = [];

export function useRoomShape(corners: Spot[], holes: Spot[][] = WHOLE): Shape[] {
  return useMemo(() => joinSeams(cutOut(corners, holes)).map((piece) => shapeOf(piece)), [corners, holes]);
}

export function shapeOf(outline: Spot[]): Shape {
  return new Shape(outline.map(({ x, z }) => new Vector2(x, z)));
}
