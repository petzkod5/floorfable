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
import { STEP } from "./use-step-keys.ts";

export type Nudging = {
  control: Pick<HoldControl, "hold" | "isDragging" | "take" | "drop" | "putBack">;
  piece: ArrangedPiece | null;
  level: Level;
  units: Units;
  arranging: Pick<Arranging, "onSay"> | null;
};
type Nudge = {
  step: (on: Nudging, by: Spot, isRepeat: boolean) => void;
  settle: (on: Nudging) => void;
  forgetOutdated: () => void;
};
type Move = { piece: ArrangedPiece; held: Hold; start: Place; saidAt: Place; told: string | null };

export function createNudge(): Nudge {
  let move: Move | null = null;
  let outdated: ArrangedPiece | null = null;

  function moveNow({ control }: Nudging): Move | null {
    return move?.held === control.hold.current ? move : null;
  }

  function step(on: Nudging, by: Spot, isRepeat: boolean): void {
    const { control, piece, arranging } = on;
    if (!piece || piece === outdated || control.isDragging()) {
      return;
    }
    const now = moveNow(on) ?? begin(control, piece);
    move = now;
    const refusal = now.held.step(by);
    const why = refusal && describeRefusal(refusal, piece, on.units);
    if (why !== null && (!isRepeat || why !== now.told)) {
      arranging?.onSay([wordsSince(now, on), why].filter((words) => words !== null).join(". "));
      now.saidAt = now.held.wanted();
    }
    now.told = why;
  }

  function settle(on: Nudging): void {
    const now = moveNow(on);
    move = null;
    if (!now) {
      return;
    }
    const isMoved = now.held.isGood() && !isSamePlace(now.held.wanted(), now.start);
    outdated = isMoved ? now.piece : outdated;
    on.control.drop();
    const words = isMoved ? wordsSince(now, on) : null;
    if (words !== null) {
      on.arranging?.onSay(words);
    }
  }

  return {
    step,
    settle,
    forgetOutdated: () => {
      outdated = null;
    },
  };
}

function begin(control: Nudging["control"], piece: ArrangedPiece): Move {
  const turned = control.hold.current?.wanted().angle ?? piece.angle;
  control.putBack();
  const held = control.take(piece, "steps");
  const start = held.wanted();
  held.show({ angle: turned });
  return { piece, held, start, saidAt: start, told: null };
}

function wordsSince({ piece, held, saidAt }: Move, { level, units }: Nudging): string | null {
  const { at } = held.wanted();
  if (distance(at, saidAt.at) < STEP / 2) {
    return null;
  }
  const room = roomAt(level, at, null);
  const isElsewhere = room !== null && room !== roomAt(level, saidAt.at, null);
  const where = isElsewhere ? `, now in ${level.placed.rooms[room]?.name ?? level.name}` : "";
  return `${describeMove(piece, { x: at.x - saidAt.at.x, z: at.z - saidAt.at.z }, units)}${where}`;
}
