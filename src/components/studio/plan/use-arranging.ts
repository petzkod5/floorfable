import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { squaredUp } from "../../../lib/plan/furniture/turn-by-room.ts";
import { roomDirection } from "../../stage/hand/room-direction.ts";
import type { Photo } from "../../stage/photo/use-photo.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import type { ViewMode } from "../../stage/view-mode.ts";
import type { OpenPanel } from "../dock/use-open-panel.ts";
import { levelOnShow } from "../home.ts";
import type { Homes } from "../use-homes.ts";
import type { Painting } from "../use-painting.ts";
import type { ViewSettings } from "../view-settings.ts";
import { arrangeOn } from "./arrange-on.ts";
import { bringNewPiece } from "./bring-new-piece.ts";
import { useNewPieces } from "./use-new-pieces.ts";
import { useSwapping } from "./use-swapping.ts";
import type { Swapping } from "./use-swapping.ts";

export type ArrangingOptions = {
  homes: Homes;
  panel: OpenPanel;
  painting: Painting;
  settings: ViewSettings;
  photo: Photo;
  say: (text: string) => void;
};
export type PickingControl = Pick<Swapping, "swapping" | "onKeep"> & {
  onPick: (piece: ArrangedPiece, byPointer: boolean) => void;
  onHoldOnPlan: (piece: ArrangedPiece) => void;
};
export type ArrangingControl = { arranging: Arranging | null; picking: PickingControl };

export function useArranging({ homes, panel, painting, settings, photo, say }: ArrangingOptions): ArrangingControl {
  const { home, mode } = homes;
  const { units } = settings;
  const onArrange = settings.furnishing.isFurnished && !photo.isOpen ? arrangeOn({ homes, units, say }) : null;
  const { carry, take, remember, ...pieces } = useNewPieces(
    onArrange && home.shown !== null && mayCarry(mode, painting)
      ? { floor: home.shown, mode, home, isChoosing: panel.name === "add" }
      : null,
  );
  const onFurnish = (): void => settings.furnishing.changeFurnished(true);
  const { pickUp, addNear, holdOnPlan } = bringNewPiece({ homes, units, say, carry, remember, onFurnish });
  const canArrange = onArrange !== null;
  const { swapping, swapped, onSwap, onSwapIn, onKeep } = useSwapping({ homes, panel, canArrange, units, say });

  function pick(piece: ArrangedPiece, byPointer: boolean): void {
    if (swapping) {
      onSwapIn(piece);
    } else if (mode !== "walk") {
      (byPointer ? pickUp : addNear)(piece, null);
    } else if (pickUp(turnedToYou(piece, homes))) {
      painting.decorating.editor?.onPutAway();
      panel.close();
    }
  }

  function onHoldOnPlan(piece: ArrangedPiece): void {
    panel.close();
    holdOnPlan(piece);
  }

  const arranging = onArrange && {
    units,
    onPickUp: pickUp,
    onAddNearby: addNear,
    onTake: take,
    ...pieces,
    swapped,
    onArrange,
    onSwap,
    onPutAway: () => carry(null, null),
    onSay: say,
  };
  return { arranging, picking: { swapping, onKeep, onPick: pick, onHoldOnPlan } };
}

function mayCarry(mode: ViewMode, { isOn, decorating }: Painting): boolean {
  return mode === "plan" || (mode === "walk" && !isOn && decorating.choice?.step !== "colors");
}

function turnedToYou(piece: ArrangedPiece, { home, poses }: Homes): ArrangedPiece {
  const level = levelOnShow(home);
  const person = poses.get();
  return level && person ? { ...piece, angle: squaredUp(person.heading, roomDirection(level, poses)) } : piece;
}
