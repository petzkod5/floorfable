import { useMemo } from "react";
import type { ReactNode } from "react";

import type { Level } from "../../../lib/house/level.ts";
import { deckOver, NOTHING_ABOVE, rimOf } from "../../../lib/house/shell.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import { Faces } from "./Faces.tsx";

type CapProps = { level: Level; above: Level | undefined; surfaces: SurfaceMaterials };

export function Cap({ level, above, surfaces }: CapProps): ReactNode {
  const { placed, cover, base } = level;
  const { cover: coverAbove, holes: holesAbove } = above ?? NOTHING_ABOVE;
  const faces = useMemo(
    () => [...rimOf({ placed, base }), ...deckOver({ cover, base }, { cover: coverAbove, holes: holesAbove })],
    [placed, cover, base, coverAbove, holesAbove],
  );
  return <Faces faces={faces} material={surfaces.trim} />;
}
