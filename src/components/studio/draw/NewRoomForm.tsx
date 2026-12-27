import { useState } from "react";
import type { ReactNode } from "react";

import { findFreeShift, shiftBy } from "../../../lib/draw/free-place.ts";
import { rectangle } from "../../../lib/draw/outline-around.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { editForRoom } from "./edit-for-draft.ts";
import { KindChoice } from "./KindChoice.tsx";
import { LengthInput } from "./LengthInput.tsx";
import type { DrawingControl } from "./use-drawing.ts";

const USUAL = { width: 4, depth: 3 };

export function NewRoomForm({ drawing, units }: { drawing: DrawingControl; units: Units }): ReactNode {
  const [size, setSize] = useState(USUAL);
  const { sketch, kind, changeKind, choose, perform } = drawing;

  function add(): void {
    if (perform(editForRoom(drawing, placeRoom(size, drawing)), "Added the room")) {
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

function placeRoom({ width, depth }: typeof USUAL, { sketch, chosen }: DrawingControl): Spot[] {
  const corners = rectangle({ x: -width / 2, z: -depth / 2 }, { x: width / 2, z: depth / 2 });
  const outlines = sketch.rooms.map((room) => room.corners);
  const beside = sketch.rooms[chosen ?? -1]?.corners;
  return outlines.length === 0
    ? corners
    : shiftBy(corners, findFreeShift(corners, beside ? [beside, ...outlines] : outlines, outlines));
}
