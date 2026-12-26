import type { ReactNode } from "react";

import type { PaintableRoom } from "../../../lib/plan/paint/paintable-rooms.ts";

type RoomChoiceProps = { rooms: PaintableRoom[]; chosen: PaintableRoom; onChoose: (room: PaintableRoom) => void };

export function RoomChoice({ rooms, chosen, onChoose }: RoomChoiceProps): ReactNode {
  return (
    <label className="surface-room">
      Room
      <select
        value={rooms.indexOf(chosen)}
        onChange={({ target }) => {
          const room = rooms[Number(target.value)];
          if (room) {
            onChoose(room);
          }
        }}
      >
        {rooms.map((room, order) => (
          <option key={room.index} value={order}>
            {room.name}
          </option>
        ))}
      </select>
    </label>
  );
}
