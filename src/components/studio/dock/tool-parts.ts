import type { Graphics } from "../../stage/graphics.ts";
import type { Photo } from "../../stage/photo/use-photo.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import type { DrawingDesk } from "../draw/use-drawing.ts";
import type { FlooringDesk } from "../flooring/use-flooring.ts";
import type { Adding } from "../plan/use-adding.ts";
import type { Homes } from "../use-homes.ts";
import type { Painting } from "../use-painting.ts";
import type { ViewSettings } from "../view-settings.ts";
import type { Tool } from "./tool.ts";
import type { OpenPanel, PanelName } from "./use-open-panel.ts";

export type ToolParts = {
  homes: Homes;
  settings: ViewSettings;
  panel: OpenPanel;
  painting: Painting;
  photo: Photo;
  graphics: Graphics;
  desk: DrawingDesk;
  layingFloors: FlooringDesk;
  adding: Adding;
  arranging: Arranging | null;
  say: (text: string) => void;
};

export function opening({ homes, panel, painting }: ToolParts, name: PanelName): Pick<Tool, "isOn" | "use"> {
  return {
    isOn: panel.name === name,
    use: () => {
      if (homes.mode === "walk") {
        painting.stopChoosing();
      } else {
        painting.putAway();
      }
      panel.toggle(name);
    },
  };
}
