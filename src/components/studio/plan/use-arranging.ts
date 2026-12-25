import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { floorToArrange } from "../../../lib/house/floor-to-arrange.ts";
import type { Level } from "../../../lib/house/level.ts";
import { refusalToAdd } from "../../../lib/plan/furniture/arrange.ts";
import { describeRefusal } from "../../../lib/plan/furniture/describe-arranging.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import type { Home } from "../home.ts";
import type { Homes } from "../use-homes.ts";
import type { ViewSettings } from "../view-settings.ts";
import { addNearby } from "./add-nearby.ts";
import { arrangeOn } from "./arrange-on.ts";
import { useNewPieces } from "./use-new-pieces.ts";

type ArrangingOptions = { homes: Homes; settings: ViewSettings; isPhotoOpen: boolean; say: (text: string) => void };
export type Adding = Pick<Arranging, "onPickUp" | "onAddNearby">;
export type ArrangingControl = { arranging: Arranging | null; adding: Adding };

export function useArranging({ homes, settings, isPhotoOpen, say }: ArrangingOptions): ArrangingControl {
  const { home, mode, latest } = homes;
  const onArrange = settings.isFurnished && !isPhotoOpen ? arrangeOn(homes, say) : null;
  const { coming, added, carry, remember } = useNewPieces(onArrange && mode === "plan" ? home.shown : null);

  function hasRoomFor(piece: ArrangedPiece): boolean {
    const now = latest();
    const level = levelOnShow(now);
    const refusal = level && refusalToAdd(floorToArrange(now.house, level));
    settings.changeFurnished(true);
    carry(null, null);
    if (refusal) {
      say(describeRefusal(refusal, piece));
    }
    return level !== null && refusal === null;
  }

  const adding: Adding = {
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
    onPutAway: () => carry(null, null),
    onSay: say,
  };
  return { arranging, adding };
}

function levelOnShow({ house, shown }: Home): Level | null {
  return shown === null ? null : (house.levels[shown] ?? null);
}
