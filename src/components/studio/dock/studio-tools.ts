import {
  AlbumIcon,
  CameraIcon,
  FurnitureIcon,
  ModelIcon,
  PaintIcon,
  RoomsIcon,
  SettingsIcon,
  SunIcon,
  WalkIcon,
} from "../../Icons.tsx";
import type { Photo } from "../../stage/photo/use-photo.ts";
import type { ViewMode } from "../../stage/view-mode.ts";
import { formatClock } from "../../sun/day-format.ts";
import type { Homes } from "../use-homes.ts";
import type { Painting } from "../use-painting.ts";
import type { ViewSettings } from "../view-settings.ts";
import { floorTools } from "./floor-tools.ts";
import type { FloorTools } from "./floor-tools.ts";
import type { Tool } from "./tool.ts";
import type { OpenPanel, PanelName } from "./use-open-panel.ts";

type Parts = { homes: Homes; settings: ViewSettings; panel: OpenPanel; painting: Painting; photo: Photo };

export function studioTools(parts: Parts): { tools: Tool[][]; floors: FloorTools } {
  return { tools: [viewTools(parts), homeTools(parts), photoTools(parts)], floors: floorTools(parts) };
}

function viewTools({ homes: { mode, changeMode }, painting }: Parts): Tool[] {
  const show = (next: ViewMode) => (): void => {
    painting.stopChoosing();
    changeMode(next);
  };
  return [
    {
      label: "Model",
      words: "Model",
      shortcut: "2",
      Icon: ModelIcon,
      isOn: mode === "model",
      use: show("model"),
    },
    {
      label: "Walk",
      words: "Walk",
      shortcut: "3",
      Icon: WalkIcon,
      isOn: mode === "walk",
      use: show("walk"),
    },
  ];
}

function homeTools({ homes, settings, panel, painting }: Parts): Tool[] {
  const { isFurnished, changeFurnished, daylight } = settings;
  const opening = (opens: PanelName): Pick<Tool, "opens" | "use"> => ({
    opens,
    use: () => {
      painting.stopChoosing();
      panel.toggle(opens);
    },
  });
  const time: Tool[] = daylight.shown
    ? [
        {
          label: "Time of day",
          words: formatClock(daylight.shown.minutes),
          shortcut: null,
          Icon: SunIcon,
          ...opening("time"),
        },
      ]
    : [];
  return [
    {
      label: "Furniture",
      shortcut: "F",
      Icon: FurnitureIcon,
      isOn: isFurnished,
      use: () => changeFurnished(!isFurnished),
    },
    {
      label: "Paint",
      shortcut: null,
      heldKey: homes.mode === "walk" ? "E" : null,
      Icon: PaintIcon,
      isOn: painting.isOn,
      use: painting.toggle,
    },
    { label: "Rooms", shortcut: "R", Icon: RoomsIcon, ...opening("rooms") },
    ...time,
    { label: "Settings", shortcut: null, Icon: SettingsIcon, ...opening("settings") },
  ];
}

function photoTools({ panel, painting, photo }: Parts): Tool[] {
  const instead = (open: () => void) => (): void => {
    panel.close();
    painting.stopChoosing();
    open();
  };
  return [
    { label: "Take a photo", shortcut: "P", Icon: CameraIcon, use: instead(photo.onTake) },
    { label: "Saved photos", shortcut: null, Icon: AlbumIcon, use: instead(photo.onOpenAlbum) },
  ];
}
