import type { ReactNode } from "react";

import { findPlaced, gapsBeside, lineWanted, wantedOf } from "../../../lib/draw/opening-draft.ts";
import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import { formatExactLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { LineMark } from "./DraftMark.tsx";
import { LengthMarks } from "./WallDraftMark.tsx";

type OpeningDraftMarkProps = {
  draft: OpeningDraft;
  before: Sketch;
  built: Sketch | null;
  refusal: string | null;
  typed: string;
  units: Units;
  pixelsPerMeter: number;
};

const WORDS_SIZE = 14;
const ABOVE = 0.35;

export function OpeningDraftMark(props: OpeningDraftMarkProps): ReactNode {
  const { draft, before, built, refusal, typed, units, pixelsPerMeter } = props;
  const wanted = wantedOf(draft);
  const line = built ? findPlaced(built, wanted) : lineWanted(before, draft);
  if (!line && draft.kind === "opening") {
    return null;
  }
  const { x, z } = line ? middleOf(line) : wanted.at;
  return (
    <>
      {built && line && <LengthMarks lines={gapsBeside(built, line)} units={units} pixelsPerMeter={pixelsPerMeter} />}
      <g className={refusal === null ? "draft" : "draft refused"}>
        {line && <LineMark line={line} />}
        <text x={x} y={z - ABOVE} fontSize={WORDS_SIZE / pixelsPerMeter}>
          {describeWidth(wanted.width, typed, units)}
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

function describeWidth(width: number, typed: string, units: Units): string {
  return typed === "" ? formatExactLength(width, units) : `${typed}|`;
}
