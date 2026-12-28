import { useEffectEvent, useLayoutEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { asShown, checkerFor } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, Place, Refusal } from "../../../lib/plan/furniture/arrange.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { liningUp } from "../../../lib/plan/furniture/line-up.ts";
import type { LineUp } from "../../../lib/plan/furniture/line-up.ts";
import type { ComingPieces } from "../coming-piece.ts";
import type { Arranging } from "./arranging.ts";
import { markNew } from "./mark-held.ts";
import { spotUnder } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";

export type CarryOptions = {
  board: RefObject<HTMLElement | null>;
  floor: FloorToArrange;
  index: number;
  scale: PlanScale;
  coming: ComingPieces;
  arranging: Arranging | null;
};
type Ground = Pick<CarryOptions, "scale"> & { lineUp: LineUp; refusalAt: (place: Place) => Refusal | null };
type Hand = { over: PointerEvent | null; angle: number; isAltHeld: boolean; at: Place | null };
export type Carry = {
  piece: ArrangedPiece | null;
  shown: ShownPiece | null;
  outline: RefObject<SVGGElement | null>;
  show: (change: Partial<Hand>) => void;
  turn: (by: number) => void;
  putDown: () => ArrangedPiece | null;
};

export function useCarry({ board, floor, index, scale, coming, arranging }: CarryOptions): Carry {
  const piece = arranging?.coming ?? null;
  const shown = useMemo(() => piece && asShown(piece, { shift: floor.shift }), [piece, floor.shift]);
  const ground = useMemo(() => piece && groundFor(floor, piece, scale), [floor, piece, scale]);
  const outline = useRef<SVGGElement>(null);
  const hand = useRef<Hand>({ over: null, angle: 0, isAltHeld: false, at: null });

  function show(change: Partial<Hand>, on = ground): void {
    const now = Object.assign(hand.current, change);
    if (!on || !shown || !board.current) {
      return;
    }
    const place = placeUnder(board.current, now, on);
    const isGood = place !== null && on.refusalAt(place) === null;
    hand.current.at = place;
    markNew(outline.current, place, isGood ? "good" : "refused");
    if (isGood) {
      coming.show({ floor: index, piece: shown, place, verdict: null });
    }
  }

  function putDown(): ArrangedPiece | null {
    const { at, angle } = hand.current;
    if (!piece || !at || arranging?.onArrange({ kind: "add", piece, ...at }) !== true) {
      return null;
    }
    coming.place();
    hand.current.over = null;
    return { ...piece, angle: piece.kind === "cabinet" ? at.angle : angle };
  }

  const pickUp = useEffectEvent((next: ArrangedPiece | null) => show({ angle: next?.angle ?? 0 }));
  const follow = useEffectEvent((on: Ground | null) => show({}, on));
  useLayoutEffect(() => {
    pickUp(piece);
    return () => coming.putAway();
  }, [piece, coming]);
  useLayoutEffect(() => follow(ground), [ground]);

  return { piece, shown, outline, show, turn: (by) => show({ angle: hand.current.angle + by }), putDown };
}

function groundFor(floor: FloorToArrange, piece: ArrangedPiece, scale: PlanScale): Ground {
  return { scale, lineUp: liningUp(floor, piece), refusalAt: checkerFor(floor, piece) };
}

function placeUnder(board: HTMLElement, { over, angle, isAltHeld }: Hand, { scale, lineUp }: Ground): Place | null {
  return over && lineUp({ at: spotUnder(board, scale, over), angle }, isAltHeld);
}
