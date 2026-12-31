import { use, useSyncExternalStore } from "react";
import type { ReactNode } from "react";

import { backsplashRun } from "../../../lib/plan/furniture/backsplash-run.ts";
import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { unitsOf } from "../hand/carrying.ts";
import type { Carrying } from "../hand/carrying.ts";
import { changePiece, isPieceChange } from "../hand/change-piece.ts";
import type { Action, RoomAction } from "./actions.ts";
import type { Choice, Editing } from "./editing.ts";
import { GroupedWheel } from "./GroupedWheel.tsx";
import { WheelPlanContext } from "./wheel-items.ts";

type WheelStepProps = {
  choice: Extract<Choice, { step: "wheel" }>;
  editing: Editing;
  carrying: Carrying;
  onPaint: (target: PaintTarget | null) => void;
};

export function WheelStep({ choice, editing, carrying, onPaint }: WheelStepProps): ReactNode {
  const { arranging, piece, sight, around } = carrying;
  const { aimedAt, onChoice } = editing;
  const seen = useSyncExternalStore(sight.subscribe, sight.get)?.piece ?? null;
  const plan = use(WheelPlanContext);

  const canHaveBacksplash =
    seen !== null && around !== null && backsplashRun(seen, around.floor, around.walls) !== null;

  function begin(action: Action | null): void {
    if (action && "does" in action && action.does === "paint") {
      onPaint(choice.target ?? aimedAt.current);
      return;
    }
    onChoice(null);
    if (action && "use" in action) {
      action.use();
    } else if (action) {
      changeRoom(action.does);
    }
  }

  function changeRoom(does: RoomAction["does"]): void {
    if (does === "put-away") {
      arranging?.onPutAway();
    } else if (does === "backsplash" && seen) {
      onChoice({ step: "backsplash", target: null, over: seen.id });
    } else if (isPieceChange(does) && seen && arranging) {
      changePiece(does, seen, arranging);
    }
  }

  function isOff(action: Action): boolean {
    if ("use" in action) {
      return action.isOff === true;
    }
    const { does } = action;
    return (does === "put-away" && piece === null) || (isPieceChange(does) && seen === null);
  }

  return (
    plan && (
      <GroupedWheel
        items={plan({
          pieceInSight: seen && nameOf(seen, unitsOf(arranging)),
          canHaveBacksplash,
          isHandFull: piece !== null,
        })}
        staysOpen={choice.staysOpen === true}
        isOff={isOff}
        onChoose={begin}
      />
    )
  );
}
