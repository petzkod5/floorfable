import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { Level } from "../../../lib/house/level.ts";
import { refusalToAdd } from "../../../lib/plan/furniture/arrange.ts";
import { describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import { squaredUp } from "../../../lib/plan/furniture/turn-by-room.ts";
import { roomDirection } from "../../stage/hand/room-direction.ts";
import type { Photo } from "../../stage/photo/use-photo.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import type { ViewMode } from "../../stage/view-mode.ts";
import type { OpenPanel } from "../dock/use-open-panel.ts";
import type { Home } from "../home.ts";
import type { Homes } from "../use-homes.ts";
import type { Painting } from "../use-painting.ts";
import type { ViewSettings } from "../view-settings.ts";
import { addNearby } from "./add-nearby.ts";
import { arrangeOn } from "./arrange-on.ts";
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
};
export type ArrangingControl = { arranging: Arranging | null; picking: PickingControl };

export function useArranging({ homes, panel, painting, settings, photo, say }: ArrangingOptions): ArrangingControl {
  const { home, mode, latest } = homes;
  const { units } = settings;
  const onArrange = settings.furnishing.isFurnished && !photo.isOpen ? arrangeOn({ homes, units, say }) : null;
  const { carry, take, remember, ...pieces } = useNewPieces(
    onArrange && home.shown !== null && mayCarry(mode, painting)
      ? { floor: home.shown, mode, home, isChoosing: panel.name === "add" }
      : null,
  );
  const canArrange = onArrange !== null;
  const { swapping, swapped, onSwap, onSwapIn, onKeep } = useSwapping({ homes, panel, canArrange, units, say });

  function hasRoomFor(piece: ArrangedPiece): boolean {
    const now = latest();
    const level = levelOnShow(now);
    const refusal = level && refusalToAdd(floorToArrange(now.house, level));
    settings.furnishing.changeFurnished(true);
    carry(null, null);
    if (refusal) {
      say(describeRefusal(refusal, piece, units));
    }
    return level !== null && refusal === null;
  }

  function pickUp(piece: ArrangedPiece): boolean {
    const { shown } = latest();
    const isPossible = hasRoomFor(piece) && shown !== null;
    if (isPossible) {
      carry(piece, { floor: shown, mode });
    }
    return isPossible;
  }

  function addNear(piece: ArrangedPiece, angle: number | null): void {
    if (hasRoomFor(piece) && addNearby({ homes: { ...homes, home: latest() }, units, say }, { piece, angle })) {
      remember(piece.id);
    }
  }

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
  return { arranging, picking: { swapping, onKeep, onPick: pick } };
}

function mayCarry(mode: ViewMode, { isOn, decorating }: Painting): boolean {
  return mode === "plan" || (mode === "walk" && !isOn && decorating.choice?.step !== "colors");
}

function turnedToYou(piece: ArrangedPiece, { home, poses }: Homes): ArrangedPiece {
  const level = levelOnShow(home);
  const person = poses.get();
  return level && person ? { ...piece, angle: squaredUp(person.heading, roomDirection(level, poses)) } : piece;
}

function levelOnShow({ house, shown }: Home): Level | null {
  return shown === null ? null : (house.levels[shown] ?? null);
}
