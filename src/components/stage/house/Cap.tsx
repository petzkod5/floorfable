import { useMemo } from "react";
import type { ReactNode } from "react";

import type { Level } from "../../../lib/house/level.ts";
import { rimOf } from "../../../lib/house/rim.ts";
import { deckOver, NOTHING_ABOVE, overheadOf } from "../../../lib/house/shell.ts";
import type { HouseStair } from "../../../lib/house/stairs.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import { Faces } from "./Faces.tsx";

type CapProps = { stairs: HouseStair[]; level: Level; above: Level | undefined; surfaces: SurfaceMaterials };

export function Cap({ stairs, level, above, surfaces }: CapProps): ReactNode {
  const { placed, cover, base } = level;
  const faces = useMemo(
    () => [
      ...rimOf({ placed, base }, stairs, above?.placed.walls),
      ...deckOver({ cover, base }, above ? overheadOf(above) : NOTHING_ABOVE),
    ],
    [stairs, placed, cover, base, above],
  );
  return <Faces faces={faces} material={surfaces.trim} />;
}
