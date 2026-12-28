import { useState } from "react";
import type { ReactNode } from "react";

import { describeWall } from "../../../lib/draw/wall-names.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import { away } from "../../../lib/plan/path.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { DIRECTIONS } from "./directions.ts";
import { editForWall, spotAfter } from "./edit-for-wall.ts";
import { LengthInput } from "./LengthInput.tsx";
import type { DrawingControl } from "./use-drawing.ts";

export function NewWallForm({ drawing, units }: { drawing: DrawingControl; units: Units }): ReactNode {
  const { floor, sketch, walls } = drawing;
  const [from, setFrom] = useState(0);
  const [toward, setToward] = useState(0);
  const [length, setLength] = useState(1);
  const wall = walls.all[from] ?? walls.all[0];
  const direction = DIRECTIONS[toward] ?? DIRECTIONS[0];

  function add(): void {
    if (wall && direction) {
      const start = middleOf(wall.line);
      const draft = { kind: "new-wall" as const, line: { start, end: away(start, direction.way, length) } };
      walls.change(editForWall(floor, draft), spotAfter(draft));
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
      <label className="draw-field">
        From the middle of
        <select value={from} onChange={({ target }) => setFrom(Number(target.value))}>
          {walls.all.map((one, index) => (
            <option key={`${one.line.start.x},${one.line.start.z},${one.line.end.x}`} value={index}>
              {describeWall(one, sketch, units)}
            </option>
          ))}
        </select>
      </label>
      <label className="draw-field">
        Direction
        <select value={toward} onChange={({ target }) => setToward(Number(target.value))}>
          {DIRECTIONS.map(({ label }, index) => (
            <option key={label} value={index}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <LengthInput label="Length" value={length} units={units} onChange={setLength} />
      <button type="submit">Add this wall</button>
    </form>
  );
}
