import { memo } from "react";
import type { ReactNode } from "react";

import type { Plan } from "../../lib/plan/model.ts";
import { withKeys } from "../../lib/with-keys.ts";
import { Floor } from "./Floor.tsx";
import { Walls } from "./Walls.tsx";

type HomeModelProps = { plan: Plan; walking: boolean };

export const HomeModel = memo<HomeModelProps>(HomeModelView);

function HomeModelView({ plan, walking }: HomeModelProps): ReactNode {
  return (
    <>
      {withKeys(plan.rooms, ({ name }) => name).map(({ key, item: room }) => (
        <Floor key={key} room={room} ceiling={walking && room.kind !== "outdoor"} />
      ))}
      <Walls walls={plan.walls} />
    </>
  );
}
