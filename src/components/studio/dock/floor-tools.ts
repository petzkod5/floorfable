import { keyOf } from "../../../lib/picture.ts";
import type { Homes } from "../use-homes.ts";
import type { Painting } from "../use-painting.ts";
import type { Command } from "./tool.ts";

export type FloorStop = { id: string; floor: number | null; name: string; isShown: boolean; show: () => void };
export type FloorArrow = Command & { label: string; keyName: string; isAtEnd: boolean };
export type FloorTools = { stops: FloorStop[]; up: FloorArrow; down: FloorArrow };

type Parts = { homes: Homes; painting: Pick<Painting, "stopChoosing"> };

export function floorTools(parts: Parts): FloorTools {
  const stops = stopsFromTheTop(parts);
  const at = stops.findIndex(({ isShown }) => isShown);
  const above = stops[at - 1];
  const below = stops[at + 1];
  return {
    stops,
    up: { label: "Floor up", shortcut: "PageUp", keyName: "Page Up", isAtEnd: !above, use: () => above?.show() },
    down: {
      label: "Floor down",
      shortcut: "PageDown",
      keyName: "Page Down",
      isAtEnd: !below,
      use: () => below?.show(),
    },
  };
}

function stopsFromTheTop({ homes: { home, mode, changeFloor }, painting }: Parts): FloorStop[] {
  const stopAt = (floor: number | null, id: string, name: string): FloorStop => ({
    id,
    floor,
    name,
    isShown: home.shown === floor,
    show: () => {
      painting.stopChoosing();
      changeFloor(floor);
    },
  });
  const isSingle = home.floors.length === 1;
  const floors = home.floors.map(({ picture, name }, index) =>
    stopAt(index, keyOf(picture), isSingle ? "Inside" : name),
  );
  const outside = mode === "model" ? [stopAt(null, "outside", "Outside")] : [];
  return [...outside, ...floors.toReversed()];
}
