import { memo } from "react";
import type { ReactNode } from "react";

import type { FloorPiece } from "../../../lib/house/floor-pieces.ts";
import type { House } from "../../../lib/house/house.ts";
import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import type { Editing } from "../edit/editing.ts";
import { useAiming } from "../edit/use-aiming.ts";
import { Furniture } from "../Furniture.tsx";
import { Mirrors } from "../Mirrors.tsx";
import type { FurnitureRelief } from "../relief/furniture-relief.ts";
import type { RiseRef } from "../rise.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import type { FurnitureState } from "../use-furniture.ts";
import { Walls } from "../Walls.tsx";
import { DoorsAndFrames } from "./DoorsAndFrames.tsx";
import { Floors } from "./Floors.tsx";
import { FloorStairs } from "./FloorStairs.tsx";

type OneFloorProps = {
  house: House;
  level: Level;
  surfaces: SurfaceMaterials;
  furniture: FurnitureState;
  relief: FurnitureRelief | null;
  rise: RiseRef;
  coats: Coat[];
  flooring: LaidFloor[];
  editing: Editing | null;
};

const UNFURNISHED: ShownPiece[] = [];
const WHOLE: Spot[][] = [];
const isFloor = (piece: FloorPiece): boolean => !isOpenBelow(piece);

export const OneFloor = memo<OneFloorProps>(OneFloorView);

function OneFloorView(props: OneFloorProps): ReactNode {
  const { house, level, surfaces, furniture, relief, rise, coats, flooring, editing } = props;
  const { plan, shift } = level;
  const { models, own, pieces } = furniture;
  const shownPieces = pieces[house.levels.indexOf(level)] ?? UNFURNISHED;
  const aiming = useAiming(editing, false);
  return (
    <>
      <Floors level={level} surfaces={surfaces} flooring={flooring} holes={WHOLE} isWanted={isFloor} />
      <Walls plan={plan} storey={level.storey} material={surfaces.walls} rise={rise} coats={coats} aiming={aiming} />
      <DoorsAndFrames
        level={level}
        stairs={house.stairs}
        pieces={shownPieces}
        rise={rise}
        coats={coats}
        aiming={aiming}
      />
      <group position={[-shift.x, 0, -shift.z]}>
        <FloorStairs house={house} level={level} surfaces={surfaces} rise={rise} />
        {models && (
          <>
            <Furniture pieces={shownPieces} models={models} own={own} relief={relief} rise={rise} />
            <Mirrors plan={level.placed} pieces={shownPieces} rise={rise} />
          </>
        )}
      </group>
    </>
  );
}
