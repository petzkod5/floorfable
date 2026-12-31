import { useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from "react";

import { FEWEST_CORNERS } from "../../../lib/draw/area-outline.ts";
import { moveAreaPart, withoutCorner } from "../../../lib/draw/reshape-area.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { answerKey, LARGE_STEP, usePause } from "../draw/step-keys.ts";
import { STEP } from "../draw/steps.ts";
import { focusOnArea } from "./areas.ts";
import type { AreaDraft, AreaOnPlan, Areas } from "./areas.ts";

type AreaKeysOptions = { board: RefObject<HTMLElement | null>; areas: Areas; units: Units };
type Target = { area: AreaOnPlan; corner: number | null };
type Nudge = Target & { by: Spot };
export type AreaKeys = {
  draft: AreaDraft | null;
  press: (event: ReactKeyboardEvent, target: Target) => void;
  settle: () => void;
};

const NOWHERE: Spot = { x: 0, z: 0 };
const TOO_FEW = `An area needs at least ${FEWEST_CORNERS} corners`;

export function useAreaKeys({ board, areas, units }: AreaKeysOptions): AreaKeys {
  const [nudge, setNudge] = useState<Nudge | null>(null);
  const isStill = ({ by }: Nudge): boolean => Math.hypot(by.x, by.z) < STEP[units] / 2;

  function step({ area, corner }: Target, way: Spot, isLarge: boolean): void {
    const isSame = nudge?.area.id === area.id && nudge.corner === corner;
    const { x, z } = isSame ? nudge.by : NOWHERE;
    const meters = STEP[units] * (isLarge ? LARGE_STEP : 1);
    const next = { area, corner, by: { x: x + way.x * meters, z: z + way.z * meters } };
    const { refusal } = isStill(next) ? { refusal: null } : areas.build(draftOf(next));
    if (refusal === null) {
      setNudge(next);
    } else {
      areas.onSay(shortReason(refusal));
    }
  }

  function settle(): void {
    setNudge(null);
    if (nudge && !isStill(nudge)) {
      areas.onDraw(draftOf(nudge));
    }
  }

  function remove({ area, corner }: Target): void {
    setNudge(null);
    if (corner === null) {
      areas.onRemove(area.id);
    } else if (area.corners.length <= FEWEST_CORNERS) {
      areas.onSay(TOO_FEW);
    } else {
      areas.onDraw({ kind: "reshape", area: area.id, corners: withoutCorner(area.corners, corner) });
      focusOnArea(board.current, area.id);
    }
  }

  function leave({ area, corner }: Target): void {
    setNudge(null);
    if (nudge) {
      return;
    }
    if (corner === null) {
      areas.onLeave();
    } else {
      focusOnArea(board.current, area.id);
    }
  }

  usePause(nudge, settle);

  return {
    draft: nudge && !isStill(nudge) ? draftOf(nudge) : null,
    press: (event, target) =>
      answerKey(event, {
        step: (way, isLarge) => step(target, way, isLarge),
        settle,
        remove: () => remove(target),
        leave: () => leave(target),
      }),
    settle,
  };
}

function draftOf({ area: { id, corners }, corner, by }: Nudge): AreaDraft {
  return corner === null
    ? { kind: "move", area: id, by }
    : { kind: "reshape", area: id, corners: moveAreaPart(corners, { kind: "corner", index: corner }, by) };
}
