import { inHandOf } from "../../stage/hand/carrying.ts";
import type { FurnitureWindowControl } from "../../stage/hand/carrying.ts";
import { useArranging } from "./use-arranging.ts";
import type { ArrangingControl, ArrangingOptions, PickingControl } from "./use-arranging.ts";
import type { BrowsingControl } from "./use-browsing.ts";
import { useFurnitureWindow } from "./use-furniture-window.ts";

export type Adding = PickingControl & { browsing: BrowsingControl };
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
  const isPicking = homes.mode === "plan" && furnitureWindow.isOpen && swapping === null;
  return {
    arranging,
    adding: { ...picking, browsing },
    isAdding: isPicking || inHandOf(arranging) !== null,
    furnitureWindow,
  };
}
