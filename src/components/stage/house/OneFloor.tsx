import { memo } from "react";
import type { ReactNode } from "react";

import type { House } from "../../../lib/house/house.ts";
import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import type { Editing } from "../edit/editing.ts";
import { useAiming } from "../edit/use-aiming.ts";
import { Floor } from "../Floor.tsx";
import { Furniture } from "../Furniture.tsx";
import type { RiseRef } from "../rise.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import type { FurnitureState } from "../use-furniture.ts";
import { Walls } from "../Walls.tsx";
import { FloorStairs } from "./FloorStairs.tsx";

type OneFloorProps = {
  house: House;
  level: Level;
  surfaces: SurfaceMaterials;
  furniture: FurnitureState;
  rise: RiseRef;
  coats: Coat[];
  editing: Editing | null;
};

export const OneFloor = memo<OneFloorProps>(OneFloorView);

function OneFloorView({ house, level, surfaces, furniture, rise, coats, editing }: OneFloorProps): ReactNode {
  const { plan, shift } = level;
  const { models, pieces } = furniture;
  const aiming = useAiming(editing, false);
  const rooms = plan.rooms.filter((room) => !isOpenBelow(room));
  return (
    <>
      {withKeys(rooms, ({ name }) => name).map(({ key, item: room }) => (
        <Floor key={key} room={room} material={surfaces.floor(room.kind)} />
      ))}
      <Walls plan={plan} storey={level.storey} material={surfaces.walls} rise={rise} coats={coats} aiming={aiming} />
      <group position={[-shift.x, 0, -shift.z]}>
        <FloorStairs house={house} level={level} surfaces={surfaces} rise={rise} />
        {models && <Furniture pieces={pieces[house.levels.indexOf(level)] ?? []} models={models} rise={rise} />}
      </group>
    </>
  );
}
