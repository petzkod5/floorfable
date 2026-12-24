import { useMemo } from "react";
import { Shape, Vector2 } from "three";

import { cutOut } from "../../lib/house/cut.ts";
import type { Spot } from "../../lib/plan/geometry.ts";

const WHOLE: Spot[][] = [];

export function useRoomShape(corners: Spot[], holes: Spot[][] = WHOLE): Shape[] {
  return useMemo(
    () => cutOut(corners, holes).map((piece) => new Shape(piece.map(({ x, z }) => new Vector2(x, z)))),
    [corners, holes],
  );
}
