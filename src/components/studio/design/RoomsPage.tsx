import type { ReactNode } from "react";

import { ROOM_USES, chosenUse } from "../../../lib/design/taste.ts";
import type { RoomUse } from "../../../lib/design/taste.ts";
import { inWords } from "./describe-taste.ts";
import type { PageProps } from "./page-props.ts";
import { roomsIn } from "./rooms-in.ts";

export function RoomsPage({ taste, home, change }: PageProps): ReactNode {
  function choose({ storey, room, name }: Omit<RoomUse, "use">, wanted: string): void {
    const use = ROOM_USES.find((one) => one === wanted);
    const others = taste.rooms.filter((one) => one.storey !== storey || one.room !== room);
    change({ rooms: use ? [...others, { storey, room, name, use }] : others });
  }

  return (
    <div className="design-rooms">
      {roomsIn(home).map((room) => (
        <label key={room.key} className="design-field">
          {room.label}
          <select value={chosenUse(taste, room) ?? ""} onChange={({ target }) => choose(room, target.value)}>
            <option value="">As its name says</option>
            {ROOM_USES.map((use) => (
              <option key={use} value={use}>
                {inWords(use)}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
