import type { ReactNode } from "react";

import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import { lengthOf } from "../../../lib/draw/spans.ts";
import { linesBeside, lineOfDraft, measureOf } from "../../../lib/draw/wall-draft.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { Segment } from "../../../lib/plan/geometry.ts";
import { formatExactLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { withKeys } from "../../../lib/with-keys.ts";

type LengthsProps = { line: Segment; sketch: Sketch; units: Units; pixelsPerMeter: number };
type LengthMarksProps = Pick<LengthsProps, "units" | "pixelsPerMeter"> & { lines: Segment[] };
type WallDraftMarkProps = Omit<LengthsProps, "line" | "sketch"> & {
  draft: WallDraft;
  built: Sketch | null;
  refusal: string | null;
  typed: string;
};

const WORDS_SIZE = 14;
const LENGTH_SIZE = 12;
const ABOVE = 0.25;

export function WallDraftMark(props: WallDraftMarkProps): ReactNode {
  const { draft, built, refusal, typed, units, pixelsPerMeter } = props;
  const line = lineOfDraft(draft);
  const { x, z } = middleOf(line);
  const measured = typed === "" ? formatExactLength(measureOf(draft), units) : `${typed}|`;
  return (
    <>
      {built && <Lengths line={line} sketch={built} units={units} pixelsPerMeter={pixelsPerMeter} />}
      <g className={refusal === null ? "draft" : "draft refused"}>
        <line x1={line.start.x} y1={line.start.z} x2={line.end.x} y2={line.end.z} />
        <text x={x} y={z - ABOVE - LENGTH_SIZE / pixelsPerMeter} fontSize={WORDS_SIZE / pixelsPerMeter}>
          {draft.kind === "wall-move" ? `Moved ${measured}` : measured}
          {refusal !== null && (
            <tspan x={x} dy={(-WORDS_SIZE * 1.25) / pixelsPerMeter}>
              {shortReason(refusal)}
            </tspan>
          )}
        </text>
      </g>
    </>
  );
}

export function Lengths({ line, sketch, units, pixelsPerMeter }: LengthsProps): ReactNode {
  return <LengthMarks lines={linesBeside(sketch, line)} units={units} pixelsPerMeter={pixelsPerMeter} />;
}

export function LengthMarks({ lines, units, pixelsPerMeter }: LengthMarksProps): ReactNode {
  return withKeys(lines, ({ start }) => `${start.x},${start.z}`).map(({ key, item }, index) => {
    const { x, z } = middleOf(item);
    const below = index === 0 ? ABOVE + LENGTH_SIZE / pixelsPerMeter : 0;
    return (
      <text key={key} className="wall-length" x={x} y={z + below} fontSize={LENGTH_SIZE / pixelsPerMeter}>
        {formatExactLength(lengthOf(item), units)}
      </text>
    );
  });
}
