import { invalidate, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useState } from "react";
import type { BufferGeometry } from "three";

import type { Paintwork } from "../../lib/plan/paint/paintwork.ts";
import type { Surface } from "../../lib/plan/paint/surfaces.ts";
import type { Decorating } from "./decorating.ts";
import { paintWalls, surfaceAt } from "./paint-walls.ts";

type BrushStrokes = {
  point: (event: ThreeEvent<PointerEvent> | null) => void;
  paint: (event: ThreeEvent<MouseEvent>) => void;
};

const LONGEST_CLICK = 5;

export function usePaintedWalls(solid: BufferGeometry, paintwork: Paintwork, decorating: Decorating): BrushStrokes {
  const { coats, painter } = decorating;
  const [pointedAt, setPointedAt] = useState<Surface | null>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const color = painter?.color ?? null;
  const surface = painter && pointedAt;

  useLayoutEffect(() => {
    paintWalls(solid, paintwork, coats, surface && { surface, color });
    invalidate();
  }, [solid, paintwork, coats, surface, color]);

  useEffect(() => {
    canvas.style.cursor = surface ? "pointer" : "";
  }, [canvas, surface]);

  function point(event: ThreeEvent<PointerEvent> | null): void {
    const isHovering = event !== null && event.pointerType !== "touch" && event.buttons === 0;
    setPointedAt(isHovering ? findSurface(paintwork, event.faceIndex) : null);
  }

  function paint({ delta, faceIndex }: ThreeEvent<MouseEvent>): void {
    const clicked = delta > LONGEST_CLICK ? null : findSurface(paintwork, faceIndex);
    if (clicked) {
      painter?.onPaint(clicked.at);
    }
  }

  return { point, paint };
}

function findSurface(paintwork: Paintwork, triangle: number | null | undefined): Surface | null {
  return typeof triangle === "number" ? surfaceAt(paintwork, triangle) : null;
}
