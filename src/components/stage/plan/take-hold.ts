import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { checkerFor, isSamePlace, placeOf } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, Place, Refusal } from "../../../lib/plan/furniture/arrange.ts";
import { snapToWall } from "../../../lib/plan/furniture/snap-to-wall.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Arranging } from "./arranging.ts";

export type Grip = "body" | "handle" | "turns" | "steps";
export type Verdict = "good" | "refused";
export type Hold = {
  readonly grip: Grip;
  wanted: () => Place;
  isGood: () => boolean;
  show: (change: Partial<Place>, isSnapping?: boolean) => void;
  step: (by: Spot) => Refusal | null;
  drop: () => void;
  putBack: () => void;
};
type Holding = Pick<Arranging, "onArrange"> & {
  piece: ArrangedPiece;
  floor: FloorToArrange;
  grip: Grip;
  onHold: (place: Place, verdict: Verdict) => void;
  onStand: (place: Place) => void;
  onRest: (place: Place) => void;
};

export function takeHold({ piece, floor, grip, onHold, onStand, onRest, onArrange }: Holding): Hold {
  const { id } = piece;
  const refusalAt = checkerFor(floor, piece);
  const start = placeOf(piece, floor);
  let wanted = start;
  let now = start;
  let refusal: Refusal | null = null;

  function show(change: Partial<Place>, isSnapping = false): void {
    wanted = { ...wanted, ...change };
    now = isSnapping && grip === "body" ? snapToWall(floor, piece, wanted) : wanted;
    refusal = refusalAt(now);
    onHold(now, refusal ? "refused" : "good");
    if (!refusal) {
      onStand(now);
    }
  }

  function step(by: Spot): Refusal | null {
    const before = wanted;
    const wasGood = refusalAt(before) === null;
    show({ at: { x: before.at.x + by.x, z: before.at.z + by.z } });
    if (!refusal || !wasGood) {
      return null;
    }
    const why = refusal;
    show(before);
    onHold(now, "refused");
    return why;
  }

  function putBack(): void {
    onStand(start);
    onRest(start);
  }

  function drop(): void {
    const isTurnedOnly = now.at.x === start.at.x && now.at.z === start.at.z;
    const isKept =
      !isSamePlace(now, start) &&
      onArrange(isTurnedOnly ? { kind: "turn", id, angle: now.angle } : { kind: "move", id, ...now });
    if (isKept) {
      onRest(now);
    } else {
      putBack();
    }
  }

  return { grip, wanted: () => wanted, isGood: () => refusal === null, show, step, drop, putBack };
}
