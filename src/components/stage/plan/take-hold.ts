import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { checkerFor, isSamePlace, placeOf } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, FurnitureEdit, Place, Refusal } from "../../../lib/plan/furniture/arrange.ts";
import { isHanging } from "../../../lib/plan/furniture/hanging.ts";
import { liningUp } from "../../../lib/plan/furniture/line-up.ts";
import { snapToWall } from "../../../lib/plan/furniture/snap-to-wall.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Arranging } from "./arranging.ts";

export type Grip = "body" | "handle" | "turns" | "steps";
export type Verdict = "good" | "refused";
export type Hold = {
  readonly grip: Grip;
  wanted: () => Place;
  now: () => Place;
  isGood: () => boolean;
  show: (change: Partial<Place>, isAltHeld?: boolean) => void;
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

const AWAY_FROM_THE_WALL: Refusal = { because: "no-wall" };

export function takeHold({ piece, floor, grip, onHold, onStand, onRest, onArrange }: Holding): Hold {
  const { id } = piece;
  const refusalAt = checkerFor(floor, piece);
  const start = placeOf(piece, floor);
  const lineUp = liningUp(floor, piece);
  const stepsAlongWall = isHanging(piece) && grip === "steps";
  let wanted = start;
  let now = start;
  let refusal: Refusal | null = null;

  function placeFor(place: Place, isAltHeld: boolean): Place {
    if (grip === "body") {
      return lineUp(place, isAltHeld);
    }
    return stepsAlongWall ? snapToWall(floor, piece, place) : place;
  }

  function show(change: Partial<Place>, isAltHeld = false): void {
    wanted = { ...wanted, ...change };
    now = placeFor(wanted, isAltHeld);
    refusal = refusalAt(now);
    onHold(now, refusal ? "refused" : "good");
    if (!refusal) {
      onStand(now);
    }
  }

  function step(by: Spot): Refusal | null {
    const [before, stood] = [wanted, now];
    const wasGood = refusal === null;
    show({ at: { x: before.at.x + by.x, z: before.at.z + by.z } });
    if (!refusal || !wasGood) {
      return stepsAlongWall && isSamePlace(now, stood) ? AWAY_FROM_THE_WALL : null;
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
    const edit = editTo(now, id, start);
    if (edit && onArrange(edit)) {
      onRest(now);
    } else {
      putBack();
    }
  }

  return { grip, wanted: () => wanted, now: () => now, isGood: () => refusal === null, show, step, drop, putBack };
}

export function editTo(now: Place, id: string, start: Place): FurnitureEdit | null {
  if (isSamePlace(now, start)) {
    return null;
  }
  const isTurnedOnly = now.at.x === start.at.x && now.at.z === start.at.z;
  return isTurnedOnly ? { kind: "turn", id, angle: now.angle } : { kind: "move", id, ...now };
}
