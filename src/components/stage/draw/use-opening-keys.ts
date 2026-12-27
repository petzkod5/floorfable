import { useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from "react";

import type { OpeningDraft } from "../../../lib/draw/opening-draft.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { DrawnOpening } from "../../../lib/draw/sketch.ts";
import { alongLine } from "../../../lib/draw/spans.ts";
import { stepOpening } from "../../../lib/draw/step-opening.ts";
import { middleOf } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Drawing } from "./drawing.ts";
import { answerKey, LARGE_STEP, LEAST_SIDEWAYS, usePause } from "./step-keys.ts";
import { STEP } from "./steps.ts";
import { useFocusOnChosen } from "./use-focus-on-chosen.ts";

type OpeningKeysOptions = { board: RefObject<HTMLElement | null>; drawing: Drawing; units: Units };
type Nudge = Extract<OpeningDraft, { kind: "opening-move" }>;
export type OpeningKeys = {
  draft: OpeningDraft | null;
  press: (event: ReactKeyboardEvent, opening: DrawnOpening) => void;
  settle: () => void;
};

const ACROSS = "Those keys run across the wall. Use the other two arrow keys to move along it";

export function useOpeningKeys({ board, drawing, units }: OpeningKeysOptions): OpeningKeys {
  const [nudge, setNudge] = useState<Nudge | null>(null);
  const keepFocus = useFocusOnChosen(board, drawing.sketch, "draw-opening");

  function step(opening: DrawnOpening, way: Spot, isLarge: boolean): void {
    const to = nudge?.from === opening ? nudge.to : middleOf(opening);
    const along = alongLine(opening, { x: opening.start.x + way.x, z: opening.start.z + way.z });
    if (Math.abs(along) < LEAST_SIDEWAYS) {
      drawing.onSay(ACROSS);
      return;
    }
    const by = Math.sign(along) * STEP[units] * (isLarge ? LARGE_STEP : 1);
    const next = stepOpening(drawing.sketch, { opening, at: to, by });
    if (next.refusal === null) {
      setNudge({ kind: "opening-move", from: opening, to: next.to, width: next.width });
    } else {
      drawing.onSay(shortReason(next.refusal));
    }
  }

  function settle(): void {
    setNudge(null);
    if (nudge && Math.abs(alongLine(nudge.from, nudge.to) - nudge.width / 2) > STEP[units] / 2) {
      keepFocus();
      drawing.onDraw(nudge);
    }
  }

  usePause(nudge, settle);

  return {
    draft: nudge,
    press: (event, opening) =>
      answerKey(event, {
        step: (way, isLarge) => step(opening, way, isLarge),
        settle,
        remove: () => {
          setNudge(null);
          keepFocus();
          drawing.openings.onRemove(opening);
        },
        leave: () => {
          setNudge(null);
          if (!nudge) {
            drawing.openings.onLeave();
          }
        },
      }),
    settle,
  };
}
