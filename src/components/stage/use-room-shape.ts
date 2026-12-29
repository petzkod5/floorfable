import { useMemo } from "react";
import { Shape, Vector2 } from "three";

import { cutOut } from "../../lib/house/cut.ts";
import { joinSeams } from "../../lib/house/join-seams.ts";
import type { Spot } from "../../lib/plan/geometry.ts";

const WHOLE: Spot[][] = [];

export function useRoomShape(corners: Spot[], holes: Spot[][] = WHOLE): Shape[] {
  return useMemo(() => shapesOf([corners], holes), [corners, holes]);
}

export function useFloorShape(outlines: Spot[][], holes: Spot[][]): Shape[] {
  return useMemo(() => shapesOf(outlines, holes), [outlines, holes]);
}

function shapesOf(outlines: Spot[][], holes: Spot[][]): Shape[] {
  const pieces = outlines.flatMap((outline) => cutOut(outline, holes));
  return joinSeams(pieces).map((piece) => new Shape(piece.map(({ x, z }) => new Vector2(x, z))));
}
