import { memo, useMemo } from "react";
import type { ReactNode } from "react";

import { isOpenBelow } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { moved } from "../../../lib/house/move-plan.ts";
import { outlinesOf, undersideOf } from "../../../lib/house/shell.ts";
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
import { Faces } from "./Faces.tsx";

type StoreyProps = {
  level: Level;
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
  const { level, above, surfaces, relief, rise, entry, walking, coats, editing } = props;
  const { plan, storey, shift, base } = level;
  const aiming = useAiming(editing, walking);
  const underside = useMemo(() => undersideOf(level, above), [level, above]);
  const holes = useMemo(() => holesIn(level, shift), [level, shift]);
  const holesAbove = useMemo(() => (above ? holesIn(above, shift) : []), [above, shift]);
  const rooms = plan.rooms.filter((room) => base === 0 || !isOpenBelow(room));
  return (
    <group position={[shift.x, base, shift.z]}>
      {withKeys(rooms, ({ name }) => name).map(({ key, item: room }) => (
        <Floor key={key} room={room} material={surfaces.floor(room.kind)} holes={holes} />
      ))}
      <Walls plan={plan} storey={storey} material={surfaces.walls} rise={rise} coats={coats} aiming={aiming} />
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

function holesIn({ holes }: Level, { x, z }: Level["shift"]): ReturnType<typeof outlinesOf> {
  return outlinesOf(holes).map((outline) => outline.map((corner) => moved(corner, { x: -x, z: -z })));
}
