import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../lib/arrangement.ts";
import type { Level } from "../../lib/house/level.ts";
import { placeOf } from "../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange } from "../../lib/plan/furniture/arrange.ts";
import { asSentence, nameOf } from "../../lib/plan/furniture/describe-arranging.ts";
import type { Units } from "../../lib/plan/units.ts";
import { pixelAt } from "../stage/plan/plan-scale.ts";
import type { PlanScale } from "../stage/plan/plan-scale.ts";

export type OnPlan = { level: Level; floor: FloorToArrange; scale: PlanScale };
type LookNoteProps = { piece: ArrangedPiece; on: OnPlan; units: Units; children: ReactNode };

export function LookNote({ piece, on: { floor, scale }, units, children }: LookNoteProps): ReactNode {
  const isOnRight = pixelAt(scale, placeOf(piece, floor).at).x < scale.width / 2;
  const name = nameOf(piece, units);
  return (
    <div
      className={isOnRight ? "panel cabinet-note on-right" : "panel cabinet-note"}
      role="group"
      aria-label={`Size and style of the ${name}`}
    >
      <strong>{asSentence(name)}</strong>
      {children}
    </div>
  );
}
