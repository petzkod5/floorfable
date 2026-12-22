import { memo } from "react";
import type { ReactNode } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import { withKeys } from "../../lib/with-keys.ts";
import { Floor } from "./Floor.tsx";
import { useSurfaces } from "./use-surfaces.ts";
import { Walls } from "./Walls.tsx";

type HomeModelProps = { plan: Plan; walking: boolean };

export const HomeModel = memo<HomeModelProps>(HomeModelView);

function HomeModelView({ plan, walking }: HomeModelProps): ReactNode {
  const surfaces = useSurfaces(plan.rooms);
  return (
    <>
      {withKeys(plan.rooms, ({ name }) => name).map(({ key, item: room }) => (
        <Floor
          key={key}
          room={room}
          floor={surfaces.floor(room.kind)}
          ceiling={walking && room.kind !== "outdoor" ? surfaces.ceiling : null}
        />
      ))}
      <Walls walls={plan.walls} material={surfaces.walls} />
    </>
  );
}
