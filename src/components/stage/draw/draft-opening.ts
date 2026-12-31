import { dragOpening, snapOpening, widthTo } from "../../../lib/draw/opening-draft.ts";
import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import { USUAL_WIDTH } from "../../../lib/draw/place-in-wall.ts";
import type { Sketch } from "../../../lib/draw/sketch.ts";
import { lengthOf } from "../../../lib/draw/spans.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { OpeningKind } from "../../../lib/plan/schema.ts";
import type { Stroke } from "./draft-from.ts";
import type { Grab } from "./grab.ts";
import { STEP } from "./steps.ts";

type GrabbedOpening = Extract<Grab, { kind: "opening" | "opening-end" }>;

export function addOpeningAt(sketch: Sketch, opening: OpeningKind, stroke: Stroke): OpeningDraft {
  return { kind: "opening", opening, at: snapped(sketch, stroke.now, USUAL_WIDTH[opening], stroke) };
}

export function moveGrabbedOpening(sketch: Sketch, grab: GrabbedOpening, stroke: Stroke): OpeningDraft {
  const { opening: from } = grab;
  if (grab.kind === "opening") {
    const width = lengthOf(from);
    return { kind: "opening-move", from, to: snapped(sketch, dragOpening(sketch, from, stroke), width, stroke), width };
  }
  const { end } = grab;
  const width = widthTo(from, end, stroke.now);
  const step = STEP[stroke.units];
  return { kind: "opening-end", from, end, width: stroke.isFree ? width : Math.round(width / step) * step };
}

function snapped(sketch: Sketch, at: Spot, width: number, { isFree, units, reach }: Stroke): Spot {
  return isFree ? at : snapOpening(sketch, at, width, { step: STEP[units], reach });
}
