import { useEffectEvent, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { asShown, placeOf } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../../../lib/plan/furniture/arrange.ts";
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
  take: (piece: ArrangedPiece, grip: Grip) => Hold;
  drop: () => void;
  dropSoon: () => void;
  putBack: () => void;
  snap: (isSnapping: boolean) => boolean;
};

const PATIENCE = 900;
const AT_REST = { verdict: null, isDragged: false };

export function useHold({ floor, index, scale, moves, marks, piece, arranging }: HoldOptions): HoldControl {
  const hold = useRef<Hold | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function mark(held: ArrangedPiece, place: Place, verdict: Verdict | null): void {
    const isDragged = verdict !== null && hold.current?.grip !== "keys";
    markHeld(marks, { id: held.id, size: asShown(held, floor), place, verdict, isDragged }, scale);
  }

  function take(taken: ArrangedPiece, grip: Grip): Hold {
    clearTimeout(timer.current);
    hold.current = takeHold({
      piece: taken,
      floor,
      grip,
      onHold: (place, verdict) => mark(taken, place, verdict),
      onStand: (place) => moves.tell({ ...place, floor: index, index: floor.onShow.pieces.indexOf(taken) }),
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
    take,
    drop,
    dropSoon: () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(drop, PATIENCE);
    },
    putBack,
    snap: (isSnapping) => {
      const isMoving = hold.current?.grip === "body";
      if (isMoving) {
        hold.current?.show({}, isSnapping);
      }
      return isMoving;
    },
  };
}
