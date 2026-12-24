import { memo } from "react";
import type { ReactNode, Ref } from "react";

import { withKeys } from "../../../lib/with-keys.ts";
import type { NamedRoom } from "./named-rooms.ts";

type RoomNamesProps = { ref: Ref<HTMLDivElement>; rooms: NamedRoom[] };

export const RoomNames = memo<RoomNamesProps>(NamesOnPlan);

function NamesOnPlan({ ref, rooms }: RoomNamesProps): ReactNode {
  return (
    <div ref={ref} className="plan-names">
      {withKeys(rooms, ({ name }) => name).map(({ key, item: { name, area } }) => (
        <p key={key}>
          <strong>{name}</strong> <span>{area}</span>
        </p>
      ))}
    </div>
  );
}
