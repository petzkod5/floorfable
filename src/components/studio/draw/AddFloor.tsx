import { useState } from "react";
import type { ReactNode } from "react";

import { outlineAround } from "../../../lib/draw/outline-around.ts";
import type { Homes } from "../use-homes.ts";
import type { DrawingControl } from "./use-drawing.ts";

type AddFloorProps = { drawing: DrawingControl; homes: Homes };

export function AddFloor({ drawing, homes }: AddFloorProps): ReactNode {
  const { floor, sketch, home, perform } = drawing;
  const { levels } = home.house;
  const [hasSameRooms, setHasSameRooms] = useState(false);

  function add(by: 1 | -1): void {
    const storey = floor + by;
    const name = nameOfFloor(storey);
    const rooms = hasSameRooms
      ? sketch.rooms.filter(({ kind }) => kind !== "outdoor")
      : [{ name: "Room", kind: "other" as const, corners: outlineAround(sketch.rooms) }];
    if (perform({ name: "draw-floor", input: { floor: storey, name, rooms } }, `Added ${name}`)) {
      homes.changeFloor(by === 1 ? levels.length : 0);
    }
  }

  return (
    <>
      <label className="draw-field">
        A new floor starts with
        <select
          value={hasSameRooms ? "rooms" : "walls"}
          onChange={({ target }) => setHasSameRooms(target.value === "rooms")}
        >
          <option value="walls">the outside walls of this floor</option>
          <option value="rooms">the same rooms as this floor</option>
        </select>
      </label>
      <div className="draw-buttons">
        {floor === levels.at(-1)?.storey && (
          <button type="button" onClick={() => add(1)}>
            Add a floor above
          </button>
        )}
        {floor === levels.at(0)?.storey && (
          <button type="button" onClick={() => add(-1)}>
            Add a floor below
          </button>
        )}
      </div>
    </>
  );
}

function nameOfFloor(storey: number): string {
  if (storey < 0) {
    return storey === -1 ? "Basement" : `Basement ${-storey}`;
  }
  return storey === 0 ? "Ground floor" : `Floor ${storey}`;
}
