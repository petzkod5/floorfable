import type { Graphics } from "../stage/graphics.ts";
import type { HomeMenuControl } from "./menu/use-home-menu.ts";
import { useGraphics } from "./use-graphics.ts";
import type { Homes } from "./use-homes.ts";

type Look = { homes: Homes; graphics: Graphics; has3d: boolean; stay: () => void };

export function useLook(homes: Homes, menu: HomeMenuControl): Look {
  const graphics = useGraphics(homes);
  const has3d = graphics.trouble === null;
  if (!menu.showsOutside || !has3d) {
    return { homes, graphics, has3d, stay: () => menu.showOutside(false) };
  }
  const outside = lookFromOutside(homes, () => menu.showOutside(false));
  return { homes: outside, graphics, has3d, stay: () => outside.changeFloor(null) };
}

function lookFromOutside(homes: Homes, stopLooking: () => void): Homes {
  const { home, mode, changeFloor, changeMode } = homes;
  return {
    ...homes,
    home: { ...home, shown: null },
    mode: "model",
    changeFloor: (floor) => {
      stopLooking();
      if (mode !== "model") {
        changeMode("model");
      }
      changeFloor(floor);
    },
    changeMode: (next) => {
      stopLooking();
      if (next === "model") {
        changeFloor(null);
      }
      changeMode(next);
    },
  };
}
