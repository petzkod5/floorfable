import type { ReactNode } from "react";

import { isOpenBelow } from "../../../lib/house/level.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import type { Destination } from "../../stage/destination.ts";
import { describeFloorSize, indoorArea } from "../describe-size.ts";
import { groundFloor } from "../home.ts";
import type { Home } from "../home.ts";

type RoomsPanelProps = { home: Home; units: Units; onGo: (destination: Destination) => void };

export function RoomsPanel({ home, units, onGo }: RoomsPanelProps): ReactNode {
  const floor = home.shown ?? groundFloor(home);
  const { name, plan } = itemAt(home.floors, floor);
  const rooms = plan.rooms.map((room, index) => ({ room, index })).filter(({ room }) => !isOpenBelow(room));
  return (
    <>
      <h2>{home.floors.length > 1 ? name : "Rooms"}</h2>
      <ul className="room-list">
        {withKeys(rooms, ({ room }) => room.name).map(({ key, item: { room, index } }) => (
          <li key={key}>
            <button type="button" onClick={() => onGo({ floor, room: index })}>
              {room.name}
              <span>{formatArea(room.area, units)}</span>
            </button>
          </li>
        ))}
      </ul>
      <dl className="floor-size">
        <dt>{plan.rooms.some(({ kind }) => kind === "garage") ? "Indoor total without garage" : "Indoor total"}</dt>
        <dd>{formatArea(indoorArea(plan), units)}</dd>
        <dt>Size</dt>
        <dd>{describeFloorSize(plan, units)}</dd>
      </dl>
    </>
  );
}
