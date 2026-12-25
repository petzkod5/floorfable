import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { isSamePlace, placeOf, refusalAt } from "../../../lib/plan/furniture/arrange.ts";
import type { FloorToArrange, Place } from "../../../lib/plan/furniture/arrange.ts";
import { snapToWall } from "../../../lib/plan/furniture/snap-to-wall.ts";
import type { Arranging } from "./arranging.ts";

export type Grip = "body" | "handle" | "keys";
export type Verdict = "good" | "refused";
export type Hold = {
  readonly grip: Grip;
  wanted: () => Place;
  isGood: () => boolean;
  show: (change: Partial<Place>, isSnapping?: boolean) => void;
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
  const start = placeOf(piece, floor);
  let wanted = start;
  let now = start;
  let isGood = false;

  function putBack(): void {
    onStand(start);
    onRest(start);
  }

  return {
    grip,
    wanted: () => wanted,
    isGood: () => isGood,
    show: (change, isSnapping = false) => {
      wanted = { ...wanted, ...change };
      now = isSnapping && grip === "body" ? snapToWall(floor, piece, wanted) : wanted;
      isGood = refusalAt(floor, piece, now) === null;
      onHold(now, isGood ? "good" : "refused");
      if (isGood) {
        onStand(now);
      }
    },
    drop: () => {
      const isTurnedOnly = now.at.x === start.at.x && now.at.z === start.at.z;
      const isKept =
        !isSamePlace(now, start) &&
        onArrange(isTurnedOnly ? { kind: "turn", id, angle: now.angle } : { kind: "move", id, ...now });
      if (isKept) {
        onRest(now);
      } else {
        putBack();
      }
    },
    putBack,
  };
}
