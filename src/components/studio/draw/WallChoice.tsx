import type { ReactNode } from "react";

import { describeWall } from "../../../lib/draw/wall-names.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { DrawingControl } from "./use-drawing.ts";

export function WallChoice({ drawing, units }: { drawing: DrawingControl; units: Units }): ReactNode {
  const { sketch, board } = drawing;
  const { all, chosen, onChoose } = board.walls;
  return (
    <label className="draw-field">
      Wall
      <select
        value={chosen ? all.indexOf(chosen) : ""}
        onChange={({ target }) => onChoose(target.value === "" ? null : (all[Number(target.value)] ?? null))}
      >
        <option value="">Choose a wall</option>
        {all.map((wall, index) => {
          const { x, z } = middleOf(wall.line);
          return (
            <option key={`${x},${z}`} value={index}>
              {describeWall(wall, sketch, units)}
            </option>
          );
        })}
      </select>
    </label>
  );
}
