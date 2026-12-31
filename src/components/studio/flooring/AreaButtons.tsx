import type { ReactNode } from "react";

import { FEWEST_CORNERS } from "../../../lib/draw/area-outline.ts";
import { addCornerAfter, moveAreaPart, withoutCorner } from "../../../lib/draw/reshape-area.ts";
import { lengthOf } from "../../../lib/draw/spans.ts";
import { edgesOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { formatStep } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { AreaOnPlan, Areas } from "../../stage/areas/areas.ts";
import { DIRECTIONS } from "../draw/directions.ts";

type AreaButtonsProps = { board: Areas; area: AreaOnPlan; units: Units };

const STEP: Record<Units, number> = { m: 0.1, ft: 0.1016 };

export function AreaButtons({ board, area, units }: AreaButtonsProps): ReactNode {
  const { corner, onChoose, onDraw, onRemove } = board;
  const { id, corners } = area;
  const step = STEP[units];
  const what = corner === null ? "area" : "corner";

  function move({ x, z }: Spot): void {
    const by = { x: x * step, z: z * step };
    onDraw(
      corner === null
        ? { kind: "move", area: id, by }
        : { kind: "reshape", area: id, corners: moveAreaPart(corners, { kind: "corner", index: corner }, by) },
    );
  }

  function addCorner(): void {
    const after = corner ?? longestSide(corners);
    onDraw({ kind: "reshape", area: id, corners: addCornerAfter(corners, after) });
    onChoose(id, after + 1);
  }

  return (
    <>
      <div className="draw-buttons" role="group" aria-label={`Move the ${what} by ${formatStep(step, units)}`}>
        <span>{corner === null ? "Move" : `Move corner ${corner + 1}`}</span>
        {DIRECTIONS.map(({ label, sign, way }) => (
          <button key={label} type="button" aria-label={`Move the ${what} ${label}`} onClick={() => move(way)}>
            {sign}
          </button>
        ))}
      </div>
      <div className="draw-buttons">
        <button type="button" onClick={addCorner}>
          Add a corner
        </button>
        {corner !== null && corners.length > FEWEST_CORNERS && (
          <button
            type="button"
            onClick={() => onDraw({ kind: "reshape", area: id, corners: withoutCorner(corners, corner) })}
          >
            Take out this corner
          </button>
        )}
        <button type="button" onClick={() => onRemove(id)}>
          Remove
        </button>
      </div>
    </>
  );
}

function longestSide(corners: Spot[]): number {
  const lengths = edgesOf(corners).map((edge) => lengthOf(edge));
  return lengths.indexOf(Math.max(...lengths));
}
