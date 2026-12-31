import type { ReactNode } from "react";

import { isOpenBelow } from "../../../lib/house/level.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { describeFloorSize, indoorArea } from "../describe-size.ts";
import { shownFloor } from "../home.ts";
import type { StudioParts } from "../studio-parts.ts";

export function FloorSummary({ studio: { homes, settings, desk } }: { studio: StudioParts }): ReactNode {
  const { units } = settings;
  const { name, plan } = shownFloor(homes.home);
  const rooms = plan.rooms.map((room, index) => ({ room, index })).filter(({ room }) => !isOpenBelow(room));
  return (
    <div className="floor-summary">
      <h2>{name}</h2>
      <p className="draw-hint">
        {formatArea(indoorArea(plan), units)}, {describeFloorSize(plan, units)}
      </p>
      <ul aria-label="Rooms on this floor">
        {withKeys(rooms, ({ room }) => room.name).map(({ key, item: { room, index } }) => (
          <li key={key}>
            <button type="button" title={`Change the ${room.name}`} onClick={() => desk.begin("choose", index)}>
              {room.name}
              <small>{formatArea(room.area, units)}</small>
            </button>
          </li>
        ))}
      </ul>
      <p className="draw-hint">Click a piece of furniture on the plan to change it, or a room here.</p>
    </div>
  );
}
