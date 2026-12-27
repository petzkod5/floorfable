import type { ReactNode } from "react";

import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import { lengthOf } from "../../../lib/draw/spans.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import { boundsOf } from "../../../lib/plan/geometry.ts";
import type { Segment } from "../../../lib/plan/geometry.ts";
import { formatLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { pointsOf } from "../plan/shapes.ts";
import { shapeOf } from "./draft-from.ts";
import type { Draft } from "./drawing.ts";
import { NewRoomMark } from "./NewRoomMark.tsx";

type DraftMarkProps = {
  draft: Exclude<Draft, WallDraft | OpeningDraft>;
  sketch: Sketch;
  refusal: string | null;
  typed: string;
  units: Units;
  pixelsPerMeter: number;
};

const WORDS_SIZE = 14;
const ABOVE = 0.15;

export function DraftMark({ draft, sketch, refusal, typed, units, pixelsPerMeter }: DraftMarkProps): ReactNode {
  const { corners, line, ...shape } = shapeOf(sketch, draft);
  const fault = refusal === null ? shape.fault : shortReason(refusal);
  const spots = corners ?? (line ? [line.start, line.end] : []);
  if (spots.length === 0) {
    return null;
  }
  const { left, right, top } = boundsOf(spots);
  return (
    <g className={fault === null ? "draft" : "draft refused"}>
      {draft.kind === "room" ? (
        <NewRoomMark draft={draft} typed={typed} units={units} pixelsPerMeter={pixelsPerMeter} />
      ) : (
        corners && <polygon points={pointsOf(corners)} />
      )}
      {line && <LineMark line={line} />}
      <text x={(left + right) / 2} y={top - ABOVE - WORDS_SIZE / pixelsPerMeter} fontSize={WORDS_SIZE / pixelsPerMeter}>
        {fault ?? describeLine(line, units)}
      </text>
    </g>
  );
}

function describeLine(line: Segment | null, units: Units): string {
  return line ? formatLength(lengthOf(line), units) : "";
}

export function LineMark({ line: { start, end } }: { line: Segment }): ReactNode {
  return <line x1={start.x} y1={start.z} x2={end.x} y2={end.z} />;
}
