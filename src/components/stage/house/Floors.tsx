import { useMemo } from "react";
import type { ReactNode } from "react";

import { floorPieces } from "../../../lib/house/floor-pieces.ts";
import type { FloorPiece } from "../../../lib/house/floor-pieces.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { Floor } from "../Floor.tsx";
import type { SurfaceMaterials } from "../surface-materials.ts";

type FloorsProps = {
  level: Level;
  surfaces: SurfaceMaterials;
  holes: Spot[][];
  isWanted: (piece: FloorPiece) => boolean;
};

export function Floors({ level, surfaces, holes, isWanted }: FloorsProps): ReactNode {
  const { placed, cover, base, shift } = level;
  const pieces = useMemo(() => floorPieces({ placed, cover, base }, holes), [placed, cover, base, holes]);
  return (
    <group position={[-shift.x, 0, -shift.z]}>
      {withKeys(
        pieces.filter((piece) => isWanted(piece)),
        ({ name }) => name,
      ).map(({ key, item: { kind, outlines } }) => (
        <Floor key={key} outlines={outlines} material={surfaces.floor(kind)} holes={holes} />
      ))}
    </group>
  );
}
