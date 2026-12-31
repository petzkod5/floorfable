import type { Graphics } from "../stage/graphics.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import { useGraphics } from "./use-graphics.ts";
import type { Homes } from "./use-homes.ts";

type Look = { homes: Homes; graphics: Graphics; has3d: boolean; stay: () => void };

export function useLook(homes: Homes, panel: OpenPanel): Look {
  const graphics = useGraphics(homes);
  const has3d = graphics.trouble === null;
  const stopLooking = (): void => panel.leave("roof");
  if (panel.name !== "roof" || !has3d) {
    return { homes, graphics, has3d, stay: stopLooking };
  }
  const outside = lookFromOutside(homes, stopLooking);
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
