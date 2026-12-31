import { useState } from "react";
import type { ReactNode } from "react";

import { shiftBy } from "../../../lib/draw/free-place.ts";
import { rectangle } from "../../../lib/draw/outline-around.ts";
import { convexParts } from "../../../lib/house/cut.ts";
import { hasFloorToLay } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { centroidOf, isInside, polygonArea } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Areas } from "../../stage/areas/areas.ts";
import { LengthInput } from "../draw/LengthInput.tsx";

type NewAreaFormProps = { board: Areas; level: Level; units: Units };

const USUAL = { width: 2, depth: 1.5 };

export function NewAreaForm({ board, level: { placed }, units }: NewAreaFormProps): ReactNode {
  const [size, setSize] = useState(USUAL);
  const [chosen, setChosen] = useState<string | null>(null);
  const rooms = placed.rooms
    .filter((room) => hasFloorToLay(room))
    .map(({ name, corners }, index) => ({ key: `${index}`, name, corners }));
  const room = rooms.find(({ key }) => key === chosen) ?? rooms[0];

  function add(): void {
    if (room) {
      const { width, depth } = size;
      const corners = rectangle({ x: -width / 2, z: -depth / 2 }, { x: width / 2, z: depth / 2 });
      board.onDraw({ kind: "new", corners: shiftBy(corners, spotWithin(room.corners)) });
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
      <label className="draw-field area-room">
        Middle of
        <select value={room?.key} onChange={({ target }) => setChosen(target.value)}>
          {rooms.map(({ key, name }) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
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
      <button type="submit">Add this area</button>
    </form>
  );
}

function spotWithin(corners: Spot[]): Spot {
  const middle = centroidOf(corners);
  const [largest = corners] = convexParts(corners).toSorted(
    (first, second) => polygonArea(second) - polygonArea(first),
  );
  return isInside(middle, corners) ? middle : centroidOf(largest);
}
