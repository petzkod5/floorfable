import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import { refusalToAdd } from "../../../lib/plan/furniture/arrange.ts";
import { describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import type { Homes } from "../use-homes.ts";
import type { ViewSettings } from "../view-settings.ts";
import { arrangeOn } from "./arrange-on.ts";

type ArrangingOptions = { homes: Homes; settings: ViewSettings; isPhotoOpen: boolean; say: (text: string) => void };
export type ArrangingControl = { arranging: Arranging | null; pickUp: (piece: ArrangedPiece) => void };

export function useArranging({ homes, settings, isPhotoOpen, say }: ArrangingOptions): ArrangingControl {
  const { home, mode, latest } = homes;
  const [held, setHeld] = useState<{ piece: ArrangedPiece; floor: number } | null>(null);
  const onArrange = settings.isFurnished && !isPhotoOpen ? arrangeOn(homes, say) : null;
  const isInHand = held !== null && onArrange !== null && mode === "plan" && home.shown === held.floor;
  if (held && !isInHand) {
    setHeld(null);
  }

  function pickUp(piece: ArrangedPiece): void {
    const { house, shown } = latest();
    const level = shown === null ? undefined : house.levels[shown];
    if (shown === null || !level) {
      return;
    }
    const refusal = refusalToAdd(floorToArrange(house, level));
    settings.changeFurnished(true);
    setHeld(refusal ? null : { piece, floor: shown });
    if (refusal) {
      say(describeRefusal(refusal, piece));
    }
  }

  const arranging = onArrange && {
    coming: isInHand ? held.piece : null,
    onArrange,
    onPickUp: pickUp,
    onPutAway: () => setHeld(null),
  };
  return { arranging, pickUp };
}
