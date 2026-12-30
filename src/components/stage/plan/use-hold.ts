import { useEffectEvent, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { asShown, placeOf } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../../../lib/plan/furniture/arrange.ts";
import { showingAt } from "../../../lib/plan/furniture/showing-in-hand.ts";
import type { PieceMoves } from "../piece-moves.ts";
import type { Arranging } from "./arranging.ts";
import { markHeld } from "./mark-held.ts";
import type { HeldMarks } from "./mark-held.ts";
import type { PlanScale } from "./plan-scale.ts";
import { takeHold } from "./take-hold.ts";
import type { Grip, Hold, Verdict } from "./take-hold.ts";

export type HoldOptions = {
  floor: FloorToArrange;
  index: number;
  scale: PlanScale;
  moves: PieceMoves;
  marks: HeldMarks;
  piece: ArrangedPiece | null;
  arranging: Arranging | null;
};
export type HoldControl = {
  hold: RefObject<Hold | null>;
  isDragging: () => boolean;
  take: (piece: ArrangedPiece, grip: Grip) => Hold;
  drop: () => void;
  dropSoon: () => void;
  putBack: () => void;
  holdAlt: (isAltHeld: boolean) => boolean;
};

const PATIENCE = 900;
const AT_REST = { verdict: null, isDragged: false };

export function useHold({ floor, index, scale, moves, marks, piece, arranging }: HoldOptions): HoldControl {
  const hold = useRef<Hold | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const isDragging = (): boolean => hold.current?.grip === "body" || hold.current?.grip === "handle";

  function mark(held: ArrangedPiece, place: Place, verdict: Verdict | null): void {
    const size = asShown(held, floor);
    markHeld(marks, { id: held.id, size, place, verdict, isDragged: verdict !== null && isDragging() }, scale);
  }

  function take(taken: ArrangedPiece, grip: Grip): Hold {
    clearTimeout(timer.current);
    const shownAt = showingAt(floor, taken);
    const on = { floor: index, index: floor.onShow.pieces.indexOf(taken) };
    hold.current = takeHold({
      piece: taken,
      floor,
      grip,
      onHold: (place, verdict) => mark(taken, place, verdict),
      onStand: (place) => moves.tell({ ...place, ...on, bottom: shownAt(place).bottom }),
      onRest: (place) => mark(taken, place, null),
      onArrange: (edit) => arranging?.onArrange(edit) ?? false,
    });
    return hold.current;
  }

  function release(): Hold | null {
    clearTimeout(timer.current);
    const held = hold.current;
    hold.current = null;
    return held;
  }

  const drop = (): void => release()?.drop();
  const putBack = (): void => release()?.putBack();
  const rest = useEffectEvent((resting: ArrangedPiece | null, { on, at }: { on: FloorToArrange; at: PlanScale }) => {
    putBack();
    if (resting) {
      const { id } = resting;
      markHeld(marks, { id, size: asShown(resting, on), place: placeOf(resting, on), ...AT_REST }, at);
    }
  });
  const leave = useEffectEvent(putBack);
  useLayoutEffect(() => rest(piece, { on: floor, at: scale }), [piece, floor, scale]);
  useLayoutEffect(() => () => leave(), []);

  return {
    hold,
    isDragging,
    take,
    drop,
    dropSoon: () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(drop, PATIENCE);
    },
    putBack,
    holdAlt: (isAltHeld) => {
      const isMoving = hold.current?.grip === "body";
      if (isMoving) {
        hold.current?.show({}, isAltHeld);
      }
      return isMoving;
    },
  };
}
