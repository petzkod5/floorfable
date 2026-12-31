import { placeOnWheel, WHEEL_RADIUS } from "../../../lib/action-wheel.ts";
import type { Push } from "../../../lib/action-wheel.ts";
import { FAN_REACH, FAN_SLICES, ITEM_REACH, placeInFan } from "../../../lib/grouped-wheel.ts";
import type { Spot } from "../../../lib/grouped-wheel.ts";
import { countParts, isGroup } from "./wheel-items.ts";
import type { WheelItem } from "./wheel-items.ts";

type Look = "off" | "chosen" | "open" | "";
export type DrawnItem = { item: WheelItem; look: Look; slice: number; at: Push };
export type DrawnWheel = { aimedAt: WheelItem | null; items: DrawnItem[]; fan: DrawnItem[] };

export function drawWheel(items: WheelItem[], spot: Spot, isOff: (item: WheelItem) => boolean): DrawnWheel {
  const { option } = spot;
  const parts = items.map((item) => countParts(item));
  const aimedAt = itemAt(items, spot);
  const open = option === null ? null : (items[option] ?? null);
  const lookOf = (item: WheelItem): Look => {
    if (isOff(item)) {
      return "off";
    }
    if (item === aimedAt) {
      return "chosen";
    }
    return item === open ? "open" : "";
  };
  return {
    aimedAt,
    items: items.map((item, slice) => ({
      item,
      look: lookOf(item),
      slice,
      at: stretch(placeOnWheel(slice, items.length), ITEM_REACH),
    })),
    fan: partsOf(open).map((item, part) => {
      const slice = placeInFan({ option: option ?? 0, part }, parts);
      return { item, look: lookOf(item), slice, at: stretch(placeOnWheel(slice, FAN_SLICES), FAN_REACH) };
    }),
  };
}

export function itemAt(items: WheelItem[], { option, part }: Spot): WheelItem | null {
  const item = option === null ? null : (items[option] ?? null);
  return part === null ? item : (partsOf(item)[part] ?? null);
}

function partsOf(item: WheelItem | null): WheelItem[] {
  return item && isGroup(item) && item.isOff !== true ? item.parts : [];
}

function stretch({ x, y }: Push, reach: number): Push {
  return { x: (x * reach) / WHEEL_RADIUS, y: (y * reach) / WHEEL_RADIUS };
}
