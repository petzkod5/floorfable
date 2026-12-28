import type { ReactNode } from "react";

import type { DrawnOpening } from "../../../lib/draw/sketch.ts";
import { lengthOf } from "../../../lib/draw/spans.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { formatStep } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { DIRECTIONS } from "./directions.ts";

type MoveOpeningButtonsProps = { opening: DrawnOpening; units: Units; onMove: (meters: number) => void };

const STEP: Record<Units, number> = { m: 0.1, ft: 0.1016 };
const LEAST_ALONG = 0.7;

export function MoveOpeningButtons({ opening, units, onMove }: MoveOpeningButtonsProps): ReactNode {
  const { start, end } = opening;
  const step = STEP[units];
  const along = (way: Spot): number => (way.x * (end.x - start.x) + way.z * (end.z - start.z)) / lengthOf(opening);
  return (
    <div className="draw-buttons" role="group" aria-label={`Move the ${opening.kind} by ${formatStep(step, units)}`}>
      <span>Move</span>
      {DIRECTIONS.filter(({ way }) => Math.abs(along(way)) > LEAST_ALONG).map(({ label, sign, way }) => (
        <button
          key={label}
          type="button"
          aria-label={`Move the ${opening.kind} ${label}`}
          onClick={() => onMove(Math.sign(along(way)) * step)}
        >
          {sign}
        </button>
      ))}
    </div>
  );
}
