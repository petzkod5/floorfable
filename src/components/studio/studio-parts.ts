import type { Destination } from "../stage/destination.ts";
import type { Decorating } from "../stage/edit/editing.ts";
import type { Arranging } from "../stage/plan/arranging.ts";
import type { FloorTools } from "./dock/floor-tools.ts";
import type { Toolbox } from "./dock/studio-tools.ts";
import type { OpenPanel } from "./dock/use-open-panel.ts";
import type { DrawingDesk } from "./draw/use-drawing.ts";
import type { HomeMenuControl } from "./menu/use-home-menu.ts";
import type { Adding } from "./plan/use-adding.ts";
import type { Homes } from "./use-homes.ts";
import type { ViewMove } from "./view-pad/view-moves.ts";
import type { ViewSettings } from "./view-settings.ts";

export type StudioParts = {
  homes: Homes;
  settings: ViewSettings;
  panel: OpenPanel;
  menu: HomeMenuControl;
  toolbox: Toolbox;
  floors: FloorTools;
  moves: ViewMove[];
  desk: DrawingDesk;
  adding: Adding;
  arranging: Arranging | null;
  decorating: Decorating;
  has3d: boolean;
  goToRoom: (destination: Destination) => void;
  say: (text: string) => void;
};
