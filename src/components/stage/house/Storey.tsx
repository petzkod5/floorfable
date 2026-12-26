import { memo, useMemo } from "react";
import type { ReactNode } from "react";

import type { House } from "../../../lib/house/house.ts";
import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Hole, Level } from "../../../lib/house/level.ts";
import { moved } from "../../../lib/house/move-plan.ts";
import { NOTHING_ABOVE, outlinesOf, undersideOf } from "../../../lib/house/shell.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { CeilingLamps } from "../CeilingLamps.tsx";
import { Ceilings } from "../Ceilings.tsx";
import type { Editing } from "../edit/editing.ts";
import { useAiming } from "../edit/use-aiming.ts";
import type { EntryRef } from "../entry.ts";
import { Floor } from "../Floor.tsx";
import type { FurnitureRelief } from "../relief/furniture-relief.ts";
import type { RiseRef } from "../rise.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import { Walls } from "../Walls.tsx";
import { DoorsAndFrames } from "./DoorsAndFrames.tsx";
import { Faces } from "./Faces.tsx";

type StoreyProps = {
  level: Level;
  stairs: House["stairs"];
  pieces: ShownPiece[];
  above: Level | undefined;
  surfaces: SurfaceMaterials;
  relief: FurnitureRelief | null;
  rise: RiseRef;
  entry: EntryRef;
  walking: boolean;
  coats: Coat[];
  editing: Editing | null;
};

export const Storey = memo<StoreyProps>(StoreyView);

function StoreyView(props: StoreyProps): ReactNode {
  const { level, stairs, pieces, above, surfaces, relief, rise, entry, walking, coats, editing } = props;
  const { plan, placed, storey, shift, base, cover, holes: ownHoles } = level;
  const { holes: ownHolesAbove } = above ?? NOTHING_ABOVE;
  const aiming = useAiming(editing, walking);
  const underside = useMemo(
    () => undersideOf({ placed, cover, base }, ownHolesAbove),
    [placed, cover, base, ownHolesAbove],
  );
  const holes = useMemo(() => holesIn(ownHoles, shift), [ownHoles, shift]);
  const holesAbove = useMemo(() => holesIn(ownHolesAbove, shift), [ownHolesAbove, shift]);
  const rooms = plan.rooms.filter((room) => base === 0 || !isOpenBelow(room));
  return (
    <group position={[shift.x, base, shift.z]}>
      {withKeys(rooms, ({ name }) => name).map(({ key, item: room }) => (
        <Floor key={key} room={room} material={surfaces.floor(room.kind)} holes={holes} />
      ))}
      <Walls plan={plan} storey={storey} material={surfaces.walls} rise={rise} coats={coats} aiming={aiming} />
      <DoorsAndFrames level={level} stairs={stairs} pieces={pieces} rise={rise} coats={coats} aiming={aiming} />
      <Ceilings
        rooms={plan.rooms}
        storey={storey}
        holes={holesAbove}
        walking={walking}
        entry={entry}
        material={surfaces.ceiling}
        coats={coats}
        aiming={aiming}
      >
        <Faces faces={underside} material={surfaces.ceiling} castShadow={false} at={[-shift.x, -base, -shift.z]} />
      </Ceilings>
      <CeilingLamps plan={plan} openings={holesAbove} relief={relief} entry={entry} />
    </group>
  );
}

function holesIn(holes: Hole[], { x, z }: Level["shift"]): ReturnType<typeof outlinesOf> {
  return outlinesOf(holes).map((outline) => outline.map((corner) => moved(corner, { x: -x, z: -z })));
}
