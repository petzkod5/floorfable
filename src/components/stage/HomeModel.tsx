import { memo } from "react";
import type { ReactNode } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import { withKeys } from "../../lib/with-keys.ts";
import { Ceilings } from "./Ceilings.tsx";
import type { EntryRef } from "./entry.ts";
import { Floor } from "./Floor.tsx";
import { useSurfaces } from "./use-surfaces.ts";
import { Walls } from "./Walls.tsx";

type HomeModelProps = { plan: Plan; walking: boolean; entry: EntryRef };

export const HomeModel = memo<HomeModelProps>(HomeModelView);

function HomeModelView({ plan, walking, entry }: HomeModelProps): ReactNode {
  const surfaces = useSurfaces(plan.rooms);
  return (
    <>
      {withKeys(plan.rooms, ({ name }) => name).map(({ key, item: room }) => (
        <Floor key={key} room={room} material={surfaces.floor(room.kind)} />
      ))}
      {walking && <Ceilings rooms={plan.rooms} material={surfaces.ceiling} entry={entry} />}
      <Walls walls={plan.walls} material={surfaces.walls} />
    </>
  );
}
