import { useMemo } from "react";
import type { ReactNode } from "react";

import type { Level } from "../../../lib/house/level.ts";
import { deckOver, rimOf } from "../../../lib/house/shell.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import { Faces } from "./Faces.tsx";

type CapProps = { level: Level; above: Level | undefined; surfaces: SurfaceMaterials };

export function Cap({ level, above, surfaces }: CapProps): ReactNode {
  const faces = useMemo(() => [...rimOf(level), ...deckOver(level, above)], [level, above]);
  return <Faces faces={faces} material={surfaces.trim} />;
}
