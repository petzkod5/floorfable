import type { ReactNode } from "react";

import type { RoomPlace } from "../../../lib/design/design.ts";
import type { Home } from "../home.ts";
import { roomsIn } from "./rooms-in.ts";

type RoomPickerProps = { home: Home; room: RoomPlace | null; onChange: (room: RoomPlace | null) => void };

export function RoomPicker({ home, room, onChange }: RoomPickerProps): ReactNode {
  const rooms = roomsIn(home);
  const chosen = rooms.find((one) => one.storey === room?.storey && one.room === room.room);
  return (
    <label className="design-field">
      What to design
      <select
        value={chosen?.key ?? ""}
        onChange={({ target }) => {
          const next = rooms.find(({ key }) => key === target.value);
          onChange(next ? { storey: next.storey, room: next.room } : null);
        }}
      >
        <option value="">The whole home</option>
        {rooms.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
