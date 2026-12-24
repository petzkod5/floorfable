import type { ReactNode, Ref } from "react";

import { isOpenBelow } from "../../lib/house/level.ts";
import type { Room } from "../../lib/plan/model.ts";
import { formatArea } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";
import { withKeys } from "../../lib/with-keys.ts";

type RoomLabelsProps = {
  ref: Ref<HTMLDivElement>;
  rooms: Room[];
  units: Units;
  onPick: ((room: number) => void) | null;
};

export function RoomLabels({ ref, rooms, units, onPick }: RoomLabelsProps): ReactNode {
  return (
    <div ref={ref} className="room-labels">
      {withKeys(rooms, ({ name }) => name).map(({ key, item: room }, index) => {
        const words = (
          <>
            <strong>{room.name}</strong>
            <span>{formatArea(room.area, units)}</span>
          </>
        );
        return (
          <div key={key}>
            {onPick && !isOpenBelow(room) ? (
              <button type="button" tabIndex={-1} onClick={() => onPick(index)}>
                {words}
              </button>
            ) : (
              <p>{words}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
