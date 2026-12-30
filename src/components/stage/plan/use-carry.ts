import { useEffectEvent, useLayoutEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { Level } from "../../../lib/house/level.ts";
import { roomAt } from "../../../lib/house/room-at.ts";
import { asShown, checkerFor } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, Place, Refusal } from "../../../lib/plan/furniture/arrange.ts";
import { linesUpByItself } from "../../../lib/plan/furniture/cabinet-joints.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import { liningUp } from "../../../lib/plan/furniture/line-up.ts";
import type { LineUp } from "../../../lib/plan/furniture/line-up.ts";
import { lookOnTheWay } from "../../../lib/plan/furniture/look-on-the-way.ts";
import { alongLongestSide, squaredUp } from "../../../lib/plan/furniture/turn-by-room.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { ComingPieces } from "../coming-piece.ts";
import type { Arranging } from "./arranging.ts";
import { markNew } from "./mark-held.ts";
import { spotUnder } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";

export type CarryOptions = {
  board: RefObject<HTMLElement | null>;
  level: Level;
  floor: FloorToArrange;
  index: number;
  scale: PlanScale;
  coming: ComingPieces;
  arranging: Arranging | null;
};
type Ground = Pick<CarryOptions, "scale"> & {
  lineUp: LineUp;
  refusalAt: (place: Place) => Refusal | null;
  firstAngleAt: (spot: Spot) => number;
  lookAt: (place: Place) => ShownPiece;
};
type Hand = { over: PointerEvent | null; angle: number | null; isAltHeld: boolean; at: Place | null };
export type Carry = {
  piece: ArrangedPiece | null;
  shown: ShownPiece | null;
  outline: RefObject<SVGGElement | null>;
  show: (change: Partial<Hand>) => void;
  turn: (by: number) => void;
  putDown: () => ArrangedPiece | null;
};

export function useCarry({ board, level, floor, index, scale, coming, arranging }: CarryOptions): Carry {
  const piece = arranging?.coming ?? null;
  const shown = useMemo(() => piece && asShown(piece, { shift: floor.shift }), [piece, floor.shift]);
  const ground = useMemo(() => piece && groundFor({ level, floor, scale }, piece), [level, floor, piece, scale]);
  const outline = useRef<SVGGElement>(null);
  const hand = useRef<Hand>({ over: null, angle: null, isAltHeld: false, at: null });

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
      coming.show({ floor: index, piece: on.lookAt(place), place, verdict: null });
    }
  }

  function putDown(): ArrangedPiece | null {
    const { at, angle } = hand.current;
    if (!piece || !at || arranging?.onArrange({ kind: "add", piece, ...at }) !== true) {
      return null;
    }
    coming.place();
    hand.current.over = null;
    return { ...piece, angle: linesUpByItself(piece) ? at.angle : (angle ?? 0) };
  }

  function turn(by: number): void {
    const { over, angle } = hand.current;
    const from = angle ?? (ground && board.current && over ? firstAngleUnder(board.current, over, ground) : 0);
    show({ angle: from + by });
  }

  const pickUp = useEffectEvent((next: ArrangedPiece | null) =>
    show({ angle: next && next.angle !== 0 ? next.angle : null }),
  );
  const follow = useEffectEvent((on: Ground | null) => show({}, on));
  useLayoutEffect(() => {
    pickUp(piece);
    return () => coming.putAway();
  }, [piece, coming]);
  useLayoutEffect(() => follow(ground), [ground]);

  return { piece, shown, outline, show, turn, putDown };
}

function groundFor(
  { level, floor, scale }: Pick<CarryOptions, "level" | "floor" | "scale">,
  piece: ArrangedPiece,
): Ground {
  return {
    scale,
    lineUp: liningUp(floor, piece),
    refusalAt: checkerFor(floor, piece),
    lookAt: lookOnTheWay(floor, piece),
    firstAngleAt: (spot) => (linesUpByItself(piece) ? squareTo(level, spot) : 0),
  };
}

function squareTo(level: Level, spot: Spot): number {
  const room = level.placed.rooms[roomAt(level, spot, null) ?? -1];
  return squaredUp(0, alongLongestSide(room?.corners ?? null));
}

function firstAngleUnder(board: HTMLElement, over: PointerEvent, { scale, firstAngleAt }: Ground): number {
  return firstAngleAt(spotUnder(board, scale, over));
}

function placeUnder(board: HTMLElement, { over, angle, isAltHeld }: Hand, ground: Ground): Place | null {
  if (!over) {
    return null;
  }
  const at = spotUnder(board, ground.scale, over);
  return ground.lineUp({ at, angle: angle ?? ground.firstAngleAt(at) }, isAltHeld);
}
