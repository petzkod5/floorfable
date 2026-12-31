import { memo, useMemo } from "react";
import type { ReactNode } from "react";

import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import { moved } from "../../../lib/house/move-plan.ts";
import { NOTHING_ABOVE, overheadOf, undersideOf } from "../../../lib/house/shell.ts";
import { cornersOfOpenings } from "../../../lib/house/stairs.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { CeilingLamps } from "../CeilingLamps.tsx";
import { Ceilings } from "../Ceilings.tsx";
import type { Editing } from "../edit/editing.ts";
import { useAiming } from "../edit/use-aiming.ts";
import type { EntryRef } from "../entry.ts";
import type { FurnitureRelief } from "../relief/furniture-relief.ts";
import type { RiseRef } from "../rise.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import { Walls } from "../Walls.tsx";
import { DoorsAndFrames } from "./DoorsAndFrames.tsx";
import { Faces } from "./Faces.tsx";
import { Floors } from "./Floors.tsx";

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
  flooring: LaidFloor[];
  editing: Editing | null;
};

const always = (): boolean => true;

export const Storey = memo<StoreyProps>(StoreyView);

function StoreyView(props: StoreyProps): ReactNode {
  const { level, stairs, pieces, above, surfaces, relief, rise, entry, walking, coats, flooring, editing } = props;
  const { plan, placed, storey, shift, base, cover } = level;
  const { gaps } = useMemo(() => (above ? overheadOf(above) : NOTHING_ABOVE), [above]);
  const aiming = useAiming(editing, walking);
  const underside = useMemo(() => undersideOf({ placed, cover, base }, gaps), [placed, cover, base, gaps]);
  const cutAt = useMemo(
    () => cornersOfOpenings(stairs, base).map((corner) => moved(corner, { x: -shift.x, z: -shift.z })),
    [stairs, base, shift],
  );
  const { gaps: holes } = useMemo(() => overheadOf(level), [level]);
  const holesAbove = useMemo(() => inOwnPlace(gaps, shift), [gaps, shift]);
  return (
    <group position={[shift.x, base, shift.z]}>
      <Floors level={level} surfaces={surfaces} flooring={flooring} holes={holes} isWanted={always} />
      <Walls
        plan={plan}
        storey={storey}
        material={surfaces.walls}
        rise={rise}
        coats={coats}
        aiming={aiming}
        cutAt={cutAt}
      />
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

function inOwnPlace(outlines: Spot[][], { x, z }: Spot): Spot[][] {
  return outlines.map((outline) => outline.map((corner) => moved(corner, { x: -x, z: -z })));
}
