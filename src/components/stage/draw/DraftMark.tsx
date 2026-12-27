import type { ReactNode } from "react";

import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import { lengthOf } from "../../../lib/draw/spans.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import { boundsOf, polygonArea } from "../../../lib/plan/geometry.ts";
import type { Segment, Spot } from "../../../lib/plan/geometry.ts";
import { formatArea, formatLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { pointsOf } from "../plan/shapes.ts";
import { shapeOf } from "./draft-from.ts";
import type { Draft } from "./drawing.ts";

type DraftMarkProps = {
  draft: Exclude<Draft, WallDraft | OpeningDraft>;
  sketch: Sketch;
  units: Units;
  pixelsPerMeter: number;
};

const WORDS_SIZE = 14;
const ABOVE = 0.15;

export function DraftMark({ draft, sketch, units, pixelsPerMeter }: DraftMarkProps): ReactNode {
  const { corners, line, fault } = shapeOf(sketch, draft);
  const spots = corners ?? (line ? [line.start, line.end] : []);
  if (spots.length === 0) {
    return null;
  }
  const { left, right, top } = boundsOf(spots);
  const isPossible = fault === null;
  return (
    <g className={isPossible ? "draft" : "draft refused"}>
      {corners && <polygon points={pointsOf(corners)} strokeWidth={2 / pixelsPerMeter} />}
      {line && <LineMark line={line} />}
      <text x={(left + right) / 2} y={top - ABOVE} fontSize={WORDS_SIZE / pixelsPerMeter}>
        {fault ?? (corners ? describeRoom(corners, units) : describeLine(line, units))}
      </text>
    </g>
  );
}

export function LineMark({ line: { start, end } }: { line: Segment }): ReactNode {
  return <line x1={start.x} y1={start.z} x2={end.x} y2={end.z} />;
}

function describeRoom(corners: Spot[], units: Units): string {
  const { left, right, top, bottom } = boundsOf(corners);
  const area = formatArea(polygonArea(corners), units);
  return `${formatLength(right - left, units)} × ${formatLength(bottom - top, units)}, ${area}`;
}

function describeLine(line: Segment | null, units: Units): string {
  return line ? formatLength(lengthOf(line), units) : "";
}
