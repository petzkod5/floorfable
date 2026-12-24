import { invalidate } from "@react-three/fiber";
import { useEffect, useMemo } from "react";

import type { Room } from "../../lib/plan/model.ts";
import { makeSurfaceMaterials } from "./surface-materials.ts";
import type { SurfaceMaterials } from "./surface-materials.ts";
import { paintSurfaceOnce } from "./surface-painter/paint-surface-once.ts";

export function useSurfaces(rooms: Room[]): SurfaceMaterials {
  const surfaces = useMemo(() => makeSurfaceMaterials(rooms.map(({ kind }) => kind)), [rooms]);
  useEffect(() => {
    const stop = surfaces.paint(paintSurfaceOnce, invalidate);
    return () => {
      stop();
      surfaces.dispose();
    };
  }, [surfaces]);
  return surfaces;
}
