import { memo, use } from "react";
import type { ReactNode } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import type { Coat } from "../../lib/plan/paint/coats.ts";
import { withKeys } from "../../lib/with-keys.ts";
import { Ceilings } from "./Ceilings.tsx";
import type { Editing } from "./edit/editing.ts";
import { useAiming } from "./edit/use-aiming.ts";
import type { EntryRef } from "./entry.ts";
import { Floor } from "./Floor.tsx";
import type { MotionRef } from "./motion.ts";
import { FloorReflections } from "./reflections/FloorReflections.tsx";
import type { RiseRef } from "./rise.ts";
import { StageLookContext } from "./stage-look.ts";
import { useClay } from "./use-clay.ts";
import { useSurfaces } from "./use-surfaces.ts";
import { Walls } from "./Walls.tsx";

type HomeModelProps = {
  plan: Plan;
  walking: boolean;
  entry: EntryRef;
  rise: RiseRef;
  motion: MotionRef;
  coats: Coat[];
  editing: Editing | null;
};

export const HomeModel = memo<HomeModelProps>(HomeModelView);

function HomeModelView({ plan, walking, entry, rise, motion, coats, editing }: HomeModelProps): ReactNode {
  const clay = useClay(use(StageLookContext).clay);
  const surfaces = useSurfaces(plan.rooms);
  const aiming = useAiming(editing, walking);
  return (
    <>
      {withKeys(plan.rooms, ({ name }) => name).map(({ key, item: room }) => (
        <Floor key={key} room={room} material={clay ?? surfaces.floor(room.kind)} />
      ))}
      {walking && (
        <Ceilings rooms={plan.rooms} material={surfaces.ceiling} entry={entry} coats={coats} aiming={aiming} />
      )}
      <Walls plan={plan} material={surfaces.walls} rise={rise} coats={coats} aiming={aiming} />
      {!clay && <FloorReflections surfaces={surfaces} walking={walking} entry={entry} motion={motion} />}
    </>
  );
}
