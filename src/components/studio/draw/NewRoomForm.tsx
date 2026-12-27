import { useState } from "react";
import type { ReactNode } from "react";

import { drawRooms } from "../../../lib/draw/draw-rooms.ts";
import { findFreeShifts, shiftBy } from "../../../lib/draw/free-place.ts";
import { rectangle } from "../../../lib/draw/outline-around.ts";
import { itemAt } from "../../../lib/item-at.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { editForRoom } from "./edit-for-draft.ts";
import { KindChoice } from "./KindChoice.tsx";
import { LengthInput } from "./LengthInput.tsx";
import type { DrawingControl } from "./use-drawing.ts";

type NewRoomFormProps = { drawing: DrawingControl; units: Units; onAdded: () => void };

const USUAL = { width: 4, depth: 3 };

export function NewRoomForm({ drawing, units, onAdded }: NewRoomFormProps): ReactNode {
  const [size, setSize] = useState(USUAL);
  const { sketch, kind, changeKind, choose, perform } = drawing;

  function add(): void {
    if (perform(editForRoom(drawing, placeRoom(size, drawing)), "Added the room. The arrow keys move it")) {
      onAdded();
      choose(sketch.rooms.length);
    }
  }

  return (
    <form
      className="draw-fields"
      onSubmit={(event) => {
        event.preventDefault();
        add();
      }}
    >
      <KindChoice value={kind} onChange={changeKind} />
      <LengthInput
        label="Width"
        value={size.width}
        units={units}
        onChange={(width) => setSize((now) => ({ ...now, width }))}
      />
      <LengthInput
        label="Depth"
        value={size.depth}
        units={units}
        onChange={(depth) => setSize((now) => ({ ...now, depth }))}
      />
      <button type="submit">Add this room</button>
    </form>
  );
}

function placeRoom({ width, depth }: typeof USUAL, { sketch, chosen, kind }: DrawingControl): Spot[] {
  const corners = rectangle({ x: -width / 2, z: -depth / 2 }, { x: width / 2, z: depth / 2 });
  const outlines = sketch.rooms.map((room) => room.corners);
  const beside = sketch.rooms[chosen ?? -1]?.corners;
  const kept = sketch.rooms.map((room, from) => ({ from, room }));
  function losesNothing(by: Spot): boolean {
    const room = { name: "", kind, corners: shiftBy(corners, by) };
    const drawn = drawRooms(sketch, [...kept, { from: null, room }]);
    return drawn.refusal === null && drawn.lost === 0;
  }
  if (outlines.length === 0) {
    return corners;
  }
  const shifts = findFreeShifts(corners, beside ? [beside, ...outlines] : outlines, outlines);
  return shiftBy(corners, shifts.find((by) => losesNothing(by)) ?? itemAt(shifts, 0));
}
