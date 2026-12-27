import { useState } from "react";
import type { ReactNode } from "react";

import { lengthOf, spotAlong } from "../../../lib/draw/spans.ts";
import { sidesOfWall } from "../../../lib/draw/wall-draft.ts";
import type { Stretch } from "../../../lib/draw/wall-stretches.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import { formatExactLength, formatStep, parseLength, parseSmallLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { Switch } from "../../Switch.tsx";
import { EntryField } from "./EntryField.tsx";
import type { DrawingControl } from "./use-drawing.ts";
import { MoveWallButtons } from "./WallButtons.tsx";

type WallPanelProps = { drawing: DrawingControl; wall: Stretch; units: Units };

const SIDES = [
  { value: "inside", label: "Inside wall" },
  { value: "outside", label: "Outside wall" },
];

export function WallPanel({ drawing, wall, units }: WallPanelProps): ReactNode {
  const { floor, walls, board } = drawing;
  const { line } = wall;
  const at = middleOf(line);
  const change = (traits: { isOutside: boolean } | { thickness: number }): void => {
    walls.change({ name: "change-wall", input: { floor, at, ...traits } }, at);
  };
  return (
    <div className="draw-room-form">
      <WallLength drawing={drawing} wall={wall} units={units} />
      <Switch
        label="Kind of wall"
        options={SIDES}
        value={wall.wall.exterior ? "outside" : "inside"}
        onChange={(side) => change({ isOutside: side === "outside" })}
      />
      <EntryField
        label="Thickness"
        value={formatStep(wall.wall.thickness, units)}
        isValid={(text) => parseSmallLength(text, units) !== null}
        onEnter={(text) => {
          const thickness = parseSmallLength(text, units);
          if (thickness !== null) {
            change({ thickness });
          }
        }}
      />
      <MoveWallButtons drawing={drawing} wall={wall} units={units} />
      <div className="draw-buttons">
        <button type="button" onClick={() => board.walls.onRemove(wall)}>
          Remove this wall
        </button>
      </div>
    </div>
  );
}

function WallLength({ drawing: { floor, walls }, wall, units }: WallPanelProps): ReactNode {
  const { line } = wall;
  const sides = sidesOfWall(line);
  const [picked, setPicked] = useState(1);
  const side = sides[picked] ?? sides[1];

  function resize(text: string): void {
    const length = parseLength(text, units);
    if (length !== null) {
      const from = { start: side.end === line.end ? line.start : line.end, end: side.end };
      const after = middleOf({ start: from.start, end: spotAlong(from, length) });
      walls.change({ name: "resize-wall", input: { floor, at: middleOf(line), end: side.end, length } }, after);
    }
  }

  return (
    <div className="draw-fields">
      <EntryField
        label="Length"
        value={formatExactLength(lengthOf(line), units)}
        isValid={(text) => parseLength(text, units) !== null}
        onEnter={resize}
      />
      <label className="draw-field">
        End that moves
        <select value={picked} onChange={({ target }) => setPicked(Number(target.value))}>
          {sides.map(({ label }, index) => (
            <option key={label} value={index}>
              {label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
