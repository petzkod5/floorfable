import { useEffectEvent, useLayoutEffect } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import type { FurnitureWindowControl } from "../../stage/hand/carrying.ts";
import type { OpenPanel } from "../dock/use-open-panel.ts";
import type { Homes } from "../use-homes.ts";
import { useBrowsing } from "./use-browsing.ts";
import type { BrowsingControl } from "./use-browsing.ts";

type FurnitureWindow = { browsing: BrowsingControl; furnitureWindow: FurnitureWindowControl };

export function useFurnitureWindow(homes: Homes, panel: OpenPanel, swapping: ArrangedPiece | null): FurnitureWindow {
  const isOpen = panel.name === "add";
  const isWalk = homes.mode === "walk";
  const browsing = useBrowsing(homes, { isOpen, swapping });
  const close = useEffectEvent(() => {
    if (isOpen) {
      panel.close();
    }
  });

  useLayoutEffect(() => {
    if (!isWalk) {
      return;
    }
    close();
    return () => close();
  }, [isWalk]);

  return { browsing, furnitureWindow: { isOpen, onOpen: () => panel.open("add") } };
}
