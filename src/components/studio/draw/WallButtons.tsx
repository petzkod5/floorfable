import type { ReactNode } from "react";

import { acrossLine } from "../../../lib/draw/spans.ts";
import type { Stretch } from "../../../lib/draw/wall-stretches.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { away } from "../../../lib/plan/path.ts";
import { formatStep } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { DIRECTIONS } from "./directions.ts";
import type { DrawingControl } from "./use-drawing.ts";

const STEP: Record<Units, number> = { m: 0.1, ft: 0.1016 };
const LEAST_SIDEWAYS = 0.7;

export function MoveWallButtons({
  drawing: { floor, walls },
  wall,
  units,
}: {
  drawing: DrawingControl;
  wall: Stretch;
  units: Units;
}): ReactNode {
  const step = STEP[units];
  const across = acrossLine(wall.line);
  const sideways = (way: Spot): number => way.x * across.x + way.z * across.z;
  const at = middleOf(wall.line);

  function move(way: Spot): void {
    const reach = Math.sign(sideways(way)) * step;
    const by = { x: across.x * reach, z: across.z * reach };
    walls.change({ name: "move-wall", input: { floor, at, by } }, away(at, by, 1));
  }

  return (
    <div className="draw-buttons" role="group" aria-label={`Move the wall by ${formatStep(step, units)}`}>
      <span>Move</span>
      {DIRECTIONS.filter(({ way }) => Math.abs(sideways(way)) > LEAST_SIDEWAYS).map(({ label, sign, way }) => (
        <button key={label} type="button" aria-label={`Move the wall ${label}`} onClick={() => move(way)}>
          {sign}
        </button>
      ))}
    </div>
  );
}
