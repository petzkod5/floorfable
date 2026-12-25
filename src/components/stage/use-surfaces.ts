import { invalidate } from "@react-three/fiber";
import { useEffect, useMemo } from "react";

import type { House } from "../../lib/house/house.ts";
import type { RoomKind } from "../../lib/plan/schema.ts";
import { makeSurfaceMaterials } from "./surface-materials.ts";
import type { SurfaceMaterials } from "./surface-materials.ts";
import { paintSurfaceOnce } from "./surface-painter/paint-surface-once.ts";

export const STEPS: RoomKind = "hallway";

export function useSurfaces({ roomKinds }: House): SurfaceMaterials {
  const surfaces = useMemo(() => makeSurfaceMaterials([STEPS, ...roomKinds], true), [roomKinds]);
  useEffect(() => {
    const stop = surfaces.paint(paintSurfaceOnce, invalidate);
    return () => {
      stop();
      surfaces.dispose();
    };
  }, [surfaces]);
  return surfaces;
}
