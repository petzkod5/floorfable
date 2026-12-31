import type { ReactNode } from "react";

import type { DrawingControl } from "./use-drawing.ts";

export function RoomChoice({ drawing: { sketch, ids, chosen, choose } }: { drawing: DrawingControl }): ReactNode {
  return (
    <label className="draw-field">
      Room
      <select value={chosen ?? ""} onChange={({ target }) => choose(target.value === "" ? null : Number(target.value))}>
        <option value="">Choose a room</option>
        {sketch.rooms.map(({ name }, index) => (
          <option key={ids[index]} value={index}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
