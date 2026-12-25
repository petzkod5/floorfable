import { useRef } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { Level } from "../../../lib/house/level.ts";
import { roomAt } from "../../../lib/house/room-at.ts";
import { isSamePlace } from "../../../lib/plan/furniture/arrange.ts";
import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import { describeMove, describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import { distance } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Arranging } from "./arranging.ts";
import type { Hold } from "./take-hold.ts";
import type { HoldControl } from "./use-hold.ts";
import { STEP, useStepKeys } from "./use-step-keys.ts";

type NudgeOptions = {
  control: HoldControl;
  piece: ArrangedPiece | null;
  level: Level;
  units: Units;
  arranging: Arranging | null;
};
type Move = { piece: ArrangedPiece; held: Hold; start: Place; saidAt: Place; told: string | null };

const PAUSE = 600;
const PAUSE_IN_BAD_PLACE = 1200;

export function useNudge({ control, piece, level, units, arranging }: NudgeOptions): void {
  const move = useRef<Move | null>(null);
  const outdated = useRef<ArrangedPiece | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function begin(taken: ArrangedPiece): Move {
    control.putBack();
    const held = control.take(taken, "steps");
    const start = held.wanted();
    return { piece: taken, held, start, saidAt: start, told: null };
  }

  function moveNow(): Move | null {
    return move.current?.held === control.hold.current ? move.current : null;
  }

  function step(by: Spot, isRepeat: boolean): void {
    clearTimeout(timer.current);
    if (!piece || piece === outdated.current || control.isDragging()) {
      return;
    }
    const now = moveNow() ?? begin(piece);
    move.current = now;
    const refusal = now.held.step(by);
    const why = refusal && describeRefusal(refusal, piece);
    if (why !== null && (!isRepeat || why !== now.told)) {
      arranging?.onSay([wordsSince(now, level, units), why].filter((words) => words !== null).join(". "));
      now.saidAt = now.held.wanted();
    }
    now.told = why;
  }

  function settle(): void {
    clearTimeout(timer.current);
    const now = moveNow();
    move.current = null;
    if (now?.held.isGood() === true && !isSamePlace(now.held.wanted(), now.start)) {
      outdated.current = now.piece;
      control.drop();
      sayAll(now);
    } else if (now) {
      control.drop();
    }
  }

  function sayAll(now: Move): void {
    const words = wordsSince(now, level, units);
    if (words !== null) {
      arranging?.onSay(words);
    }
  }

  useStepKeys(piece !== null, {
    onStep: step,
    onPause: () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(settle, moveNow()?.held.isGood() === false ? PAUSE_IN_BAD_PLACE : PAUSE);
    },
    onOther: settle,
  });
}

function wordsSince({ piece, held, saidAt }: Move, level: Level, units: Units): string | null {
  const { at } = held.wanted();
  if (distance(at, saidAt.at) < STEP / 2) {
    return null;
  }
  const room = roomAt(level, at, null);
  const isElsewhere = room !== null && room !== roomAt(level, saidAt.at, null);
  const where = isElsewhere ? `, now in ${level.placed.rooms[room]?.name ?? level.name}` : "";
  return `${describeMove(piece, { x: at.x - saidAt.at.x, z: at.z - saidAt.at.z }, units)}${where}`;
}
