import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { Place } from "../../../lib/plan/furniture/arrange.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Grip } from "./take-hold.ts";
import type { HoldControl } from "./use-hold.ts";

export type PieceDrag = { onMove: (goal: Spot, isSnapping: boolean) => void; onEnd: (isDropped: boolean) => void };

export function dragPiece(control: HoldControl, piece: ArrangedPiece, grip: Grip, from: Spot): PieceDrag {
  const { hold, take, drop, putBack } = control;
  const turned = hold.current?.wanted().angle ?? piece.angle;
  const held = take(piece, grip);
  held.show({ angle: turned });
  let before = from;
  return {
    onMove: (goal, isSnapping) => {
      if (hold.current === held) {
        const wanted = held.wanted();
        held.show(grip === "body" ? moved(wanted, before, goal) : turnedBy(wanted, before, goal), isSnapping);
        before = goal;
      }
    },
    onEnd: (isDropped) => {
      if (hold.current === held) {
        (isDropped ? drop : putBack)();
      }
    },
  };
}

function moved({ at }: Place, before: Spot, goal: Spot): Partial<Place> {
  return { at: { x: at.x + goal.x - before.x, z: at.z + goal.z - before.z } };
}

function turnedBy({ at, angle }: Place, before: Spot, goal: Spot): Partial<Place> {
  const angleTo = (spot: Spot): number => Math.atan2(spot.x - at.x, spot.z - at.z);
  return { angle: angle + angleTo(goal) - angleTo(before) };
}
