import type { ReactNode, Ref } from "react";

import type { Room } from "../../lib/plan/model.ts";
import { formatArea } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";
import { withKeys } from "../../lib/with-keys.ts";

type PickRoom = ((room: Room) => void) | undefined;
type RoomLabelsProps = { ref: Ref<HTMLDivElement>; rooms: Room[]; units: Units; onPick?: PickRoom };

export function RoomLabels({ ref, rooms, units, onPick }: RoomLabelsProps): ReactNode {
  return (
    <div ref={ref} className="room-labels">
      {withKeys(rooms, ({ name }) => name).map(({ key, item: room }) => (
        <div key={key}>
          <RoomLabel room={room} units={units} onPick={onPick} />
        </div>
      ))}
    </div>
  );
}

function RoomLabel({ room, units, onPick }: { room: Room; units: Units; onPick: PickRoom }): ReactNode {
  const words = (
    <>
      <strong>{room.name}</strong>
      <span>{formatArea(room.area, units)}</span>
    </>
  );
  if (!onPick) {
    return words;
  }
  return (
    <button type="button" title={`Walk into ${room.name}`} onClick={() => onPick(room)}>
      {words}
    </button>
  );
}
