import { useMemo } from "react";
import type { ReactNode } from "react";

import { areasOn } from "../../../lib/house/areas-on.ts";
import { floorPieces } from "../../../lib/house/floor-pieces.ts";
import type { FloorPiece } from "../../../lib/house/floor-pieces.ts";
import { layFloors } from "../../../lib/house/lay-floors.ts";
import type { Level } from "../../../lib/house/level.ts";
import { overheadOf } from "../../../lib/house/shell.ts";
import { finishAt, floorPlaceOf } from "../../../lib/plan/flooring/flooring.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { Floor } from "../Floor.tsx";
import type { SurfaceMaterials } from "../surface-materials.ts";

type FloorsProps = {
  level: Level;
  surfaces: SurfaceMaterials;
  flooring: LaidFloor[];
  holes: Spot[][];
  isWanted: (piece: FloorPiece) => boolean;
};

export function Floors({ level, surfaces, flooring, holes, isWanted }: FloorsProps): ReactNode {
  const { plan, storey, placed, cover, base, shift } = level;
  const pieces = useMemo(
    () => floorPieces({ placed, cover, base }, holes).filter((piece) => isWanted(piece)),
    [placed, cover, base, holes, isWanted],
  );
  const shapes = useMemo(() => {
    const finishes = plan.rooms.map((room) => finishAt(flooring, floorPlaceOf(room, storey)));
    const wells = overheadOf(level).gaps;
    return layFloors(pieces, { holes, wells, finishes, areas: areasOn(level, flooring) });
  }, [level, plan, storey, pieces, holes, flooring]);
  return (
    <group position={[-shift.x, 0, -shift.z]}>
      {withKeys(shapes, ({ name, part }) => `${part} ${name}`).map(({ key, item: { kind, finish, outlines } }) => (
        <Floor key={key} outlines={outlines} material={surfaces.floor(kind, finish)} />
      ))}
    </group>
  );
}
