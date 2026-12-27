import { useEffect, useEffectEvent, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from "react";

import { shortReason } from "../../../lib/draw/short-reason.ts";
import { acrossLine } from "../../../lib/draw/spans.ts";
import { shiftSideways } from "../../../lib/draw/wall-draft.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import type { Stretch } from "../../../lib/draw/wall-stretches.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { ARROW_WAYS } from "./arrow-ways.ts";
import type { Drawing } from "./drawing.ts";
import { STEP } from "./steps.ts";
import { useFocusOnChosen } from "./use-focus-on-chosen.ts";

type WallKeysOptions = { board: RefObject<HTMLElement | null>; drawing: Drawing; units: Units };
type Nudge = { wall: Stretch; meters: number };
export type WallKeys = {
  draft: WallDraft | null;
  press: (event: ReactKeyboardEvent, wall: Stretch) => void;
  settle: () => void;
};
type Step = { wall: Stretch; way: Spot; isLarge: boolean };

const PAUSE = 600;
const LEAST_SIDEWAYS = 0.35;
const LARGE_STEP = 10;
const ALONG = "Those keys run along this wall. Use the other two arrow keys to move it";

export function useWallKeys({ board, drawing, units }: WallKeysOptions): WallKeys {
  const [nudge, setNudge] = useState<Nudge | null>(null);
  const keepFocus = useFocusOnChosen(board, drawing.sketch);

  function step(wanted: Step): void {
    const next = takeStep(wanted, nudge, { drawing, units });
    if (typeof next === "string") {
      drawing.onSay(next);
    } else {
      setNudge(next);
    }
  }

  function settle(): void {
    setNudge(null);
    if (nudge && Math.abs(nudge.meters) > STEP[units] / 2) {
      keepFocus();
      drawing.onDraw(shiftSideways(nudge.wall.line, nudge.meters));
    }
  }

  function remove(wall: Stretch): void {
    setNudge(null);
    keepFocus();
    drawing.walls.onRemove(wall);
  }

  function leave(): void {
    setNudge(null);
    if (!nudge) {
      drawing.walls.onLeave();
    }
  }

  usePause(nudge, settle);

  return {
    draft: nudge && shiftSideways(nudge.wall.line, nudge.meters),
    press: (event, wall) => {
      const way = ARROW_WAYS.get(event.key);
      const act = way
        ? (): void => step({ wall, way, isLarge: event.shiftKey })
        : actionsFor(wall, { settle, remove, leave }).get(event.key);
      if (act && !(event.ctrlKey || event.metaKey || event.altKey || (event.repeat && !way))) {
        event.preventDefault();
        event.stopPropagation();
        act();
      }
    },
    settle,
  };
}

function actionsFor(
  wall: Stretch,
  { settle, remove, leave }: { settle: () => void; remove: (wall: Stretch) => void; leave: () => void },
): Map<string, () => void> {
  return new Map([
    ["Enter", settle],
    ["Delete", (): void => remove(wall)],
    ["Backspace", (): void => remove(wall)],
    ["Escape", leave],
  ]);
}

function takeStep(
  { wall, way, isLarge }: Step,
  nudge: Nudge | null,
  { drawing, units }: Pick<WallKeysOptions, "drawing" | "units">,
): Nudge | string {
  const across = acrossLine(wall.line);
  const sideways = way.x * across.x + way.z * across.z;
  if (Math.abs(sideways) < LEAST_SIDEWAYS) {
    return ALONG;
  }
  const before = nudge?.wall === wall ? nudge.meters : 0;
  const meters = before + Math.sign(sideways) * STEP[units] * (isLarge ? LARGE_STEP : 1);
  if (Math.abs(meters) < STEP[units] / 2) {
    return { wall, meters: 0 };
  }
  const { refusal } = drawing.build(shiftSideways(wall.line, meters));
  return refusal === null ? { wall, meters } : shortReason(refusal);
}

function usePause(nudge: Nudge | null, settle: () => void): void {
  const settleLater = useEffectEvent(settle);
  useEffect(() => {
    if (!nudge) {
      return;
    }
    const timer = setTimeout(() => settleLater(), PAUSE);
    return () => clearTimeout(timer);
  }, [nudge]);
}
