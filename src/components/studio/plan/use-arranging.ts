import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { Level } from "../../../lib/house/level.ts";
import { refusalToAdd } from "../../../lib/plan/furniture/arrange.ts";
import { describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import type { OpenPanel } from "../dock/use-open-panel.ts";
import type { Home } from "../home.ts";
import type { Homes } from "../use-homes.ts";
import type { ViewSettings } from "../view-settings.ts";
import { addNearby } from "./add-nearby.ts";
import { arrangeOn } from "./arrange-on.ts";
import { useNewPieces } from "./use-new-pieces.ts";
import { useSwapping } from "./use-swapping.ts";
import type { Swapping } from "./use-swapping.ts";

type ArrangingOptions = {
  homes: Homes;
  panel: OpenPanel;
  settings: ViewSettings;
  isPhotoOpen: boolean;
  say: (text: string) => void;
};
export type Adding = Pick<Arranging, "onPickUp" | "onAddNearby"> & Omit<Swapping, "onSwap">;
export type ArrangingControl = { arranging: Arranging | null; adding: Adding };

export function useArranging({ homes, panel, settings, isPhotoOpen, say }: ArrangingOptions): ArrangingControl {
  const { home, mode, latest } = homes;
  const onArrange = settings.furnishing.isFurnished && !isPhotoOpen ? arrangeOn(homes, say) : null;
  const { coming, added, carry, remember } = useNewPieces(onArrange && mode === "plan" ? home.shown : null);

  const { onSwap, ...swap } = useSwapping({ homes, panel, canArrange: onArrange !== null, say });

  function hasRoomFor(piece: ArrangedPiece): boolean {
    const now = latest();
    const level = levelOnShow(now);
    const refusal = level && refusalToAdd(floorToArrange(now.house, level));
    settings.furnishing.changeFurnished(true);
    carry(null, null);
    if (refusal) {
      say(describeRefusal(refusal, piece));
    }
    return level !== null && refusal === null;
  }

  const adding: Adding = {
    ...swap,
    onPickUp: (piece) => {
      if (hasRoomFor(piece)) {
        carry(piece, latest().shown);
      }
    },
    onAddNearby: (piece, angle) => {
      if (hasRoomFor(piece) && addNearby({ ...homes, home: latest() }, { piece, angle, say })) {
        remember(piece.id);
      }
    },
  };
  const arranging = onArrange && {
    ...adding,
    coming,
    added,
    onArrange,
    onSwap,
    onPutAway: () => carry(null, null),
    onSay: say,
  };
  return { arranging, adding };
}

function levelOnShow({ house, shown }: Home): Level | null {
  return shown === null ? null : (house.levels[shown] ?? null);
}
