import { useState } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import { FIRST_APPLIANCE } from "../../../lib/plan/furniture/appliances.ts";
import { FIRST_CABINET, FIRST_VANITY_CABINET } from "../../../lib/plan/furniture/cabinets.ts";
import type { CabinetStyle } from "../../../lib/plan/furniture/cabinets.ts";
import { newAppliancePiece, newCabinetPiece, newShowerPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { FIRST_SHOWER } from "../../../lib/plan/furniture/showers.ts";
import { inHandOf } from "../../stage/hand/carrying.ts";
import type { FurnitureWindowControl } from "../../stage/hand/carrying.ts";
import { keepIfRoom, pieceItem } from "../walk/hotbar.ts";
import { useArranging } from "./use-arranging.ts";
import type { ArrangingControl, ArrangingOptions, PickingControl } from "./use-arranging.ts";
import type { Browsing, BrowsingControl, Source } from "./use-browsing.ts";
import { rememberingStyle, useCabinetStyle } from "./use-cabinet-style.ts";
import type { CabinetStyleControl } from "./use-cabinet-style.ts";
import { useFurnitureWindow } from "./use-furniture-window.ts";

export type Adding = PickingControl & {
  browsing: BrowsingControl;
  cabinetStyle: CabinetStyleControl;
  pointed: ArrangedPiece | null;
  onPoint: (piece: ArrangedPiece) => void;
  browse: (source: Source) => void;
};
type AddingControl = Pick<ArrangingControl, "arranging"> & {
  adding: Adding;
  isAdding: boolean;
  furnitureWindow: FurnitureWindowControl;
};

export function useAdding(options: ArrangingOptions): AddingControl {
  const { arranging, picking } = useArranging(options);
  const { swapping } = picking;
  const { homes, panel } = options;
  const { browsing, furnitureWindow } = useFurnitureWindow(homes, panel, swapping);
  const cabinetStyle = useCabinetStyle(homes.home);
  const [pointed, setPointed] = useState<ArrangedPiece | null>(null);

  function pick(piece: ArrangedPiece, byPointer: boolean): void {
    if (homes.mode === "walk" && !swapping) {
      keepIfRoom(pieceItem(piece));
    }
    picking.onPick(piece, byPointer);
  }

  function browse(next: Source): void {
    browsing.change({ source: next });
    panel.open("add");
  }

  const isPicking = homes.mode === "plan" && furnitureWindow.isOpen && swapping === null;
  return {
    arranging: rememberingStyle(arranging, cabinetStyle),
    adding: {
      ...picking,
      browsing,
      cabinetStyle,
      browse,
      pointed: pieceBeingMade(browsing.now, cabinetStyle.last) ?? pointed,
      onPoint: setPointed,
      onPick: pick,
    },
    isAdding: isPicking || inHandOf(arranging) !== null,
    furnitureWindow,
  };
}

function pieceBeingMade(now: Browsing, style: CabinetStyle): ArrangedPiece | null {
  const { source, cabinet, appliance } = now;
  if (source === "cabinets") {
    return newCabinetPiece(cabinet ?? { ...FIRST_CABINET, style });
  }
  if (source === "bathroom") {
    return bathroomPiece(now, style);
  }
  return source === "appliances" ? newAppliancePiece(appliance ?? FIRST_APPLIANCE) : null;
}

function bathroomPiece({ bathroomKind, bathroomCabinet, shower }: Browsing, style: CabinetStyle): ArrangedPiece {
  return bathroomKind === "shower"
    ? newShowerPiece(shower ?? FIRST_SHOWER)
    : newCabinetPiece(bathroomCabinet ?? { ...FIRST_VANITY_CABINET, style });
}
