import { invalidate } from "@react-three/fiber";
import { useEffect, useMemo } from "react";

import type { House } from "../../lib/house/house.ts";
import type { LaidFloor } from "../../lib/plan/flooring/flooring.ts";
import type { RoomKind } from "../../lib/plan/schema.ts";
import { makeSurfaceMaterials } from "./surface-materials.ts";
import type { SurfaceMaterials } from "./surface-materials.ts";
import { paintSurfaceOnce } from "./surface-painter/paint-surface-once.ts";

export const STEPS: RoomKind = "hallway";

export function useSurfaces({ roomKinds }: House, flooring: LaidFloor[]): SurfaceMaterials {
  const surfaces = useMemo(() => makeSurfaceMaterials([STEPS, ...roomKinds]), [roomKinds]);
  const withFloors = useMemo(() => {
    surfaces.floors.add(flooring);
    return surfaces;
  }, [surfaces, flooring]);
  useEffect(() => surfaces.floors.keepOnly(flooring), [surfaces, flooring]);
  useEffect(() => {
    const stop = surfaces.paint(paintSurfaceOnce, invalidate);
    return () => {
      stop();
      surfaces.dispose();
    };
  }, [surfaces]);
  return withFloors;
}
