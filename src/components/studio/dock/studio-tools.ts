import { isStarter } from "../../../lib/home/starter-home.ts";
import {
  AddIcon,
  AlbumIcon,
  CameraIcon,
  FurnitureIcon,
  ModelIcon,
  PaintIcon,
  PlanIcon,
  RedoIcon,
  RoomsIcon,
  SettingsIcon,
  SunIcon,
  UndoIcon,
  WalkIcon,
} from "../../Icons.tsx";
import type { Graphics } from "../../stage/graphics.ts";
import { inHandOf } from "../../stage/hand/carrying.ts";
import type { Photo } from "../../stage/photo/use-photo.ts";
import type { Arranging } from "../../stage/plan/arranging.ts";
import type { ViewMode } from "../../stage/view-mode.ts";
import { formatClock } from "../../sun/day-format.ts";
import { AssistantIcon } from "../assistant/AssistantIcon.tsx";
import { DesignIcon } from "../design/DesignIcon.tsx";
import { DrawIcon } from "../draw/DrawIcon.tsx";
import type { Homes } from "../use-homes.ts";
import type { Painting } from "../use-painting.ts";
import type { ViewSettings } from "../view-settings.ts";
import { floorTools } from "./floor-tools.ts";
import type { FloorTools } from "./floor-tools.ts";
import { withoutSingleKeys } from "./shortcuts.ts";
import type { Tool } from "./tool.ts";
import type { OpenPanel, PanelName } from "./use-open-panel.ts";

type Parts = {
  homes: Homes;
  settings: ViewSettings;
  panel: OpenPanel;
  painting: Painting;
  photo: Photo;
  graphics: Graphics;
  arranging: Arranging | null;
  say: (text: string) => void;
};

const BACK_AND_FORTH = "M";

export function studioTools(parts: Parts): { tools: Tool[][]; floors: FloorTools } {
  const tools = [viewTools(parts), historyTools(parts), homeTools(parts), photoTools(parts)];
  return {
    tools: tools.map((group) => group.map((tool) => asPossible(tool, parts))),
    floors: floorTools(parts),
  };
}

function asPossible(tool: Tool, { graphics, settings, homes, panel }: Parts): Tool {
  if (tool.needs3d === true && panel.name === "draw" && isStarter(homes.home)) {
    return { ...tool, isOff: true, whyOff: "once a room is drawn" };
  }
  const withKeys = settings.hasSingleKeys ? tool : { ...withoutSingleKeys(tool), heldKey: null };
  return graphics.trouble === null ? withKeys : without3d(withKeys);
}

function without3d(tool: Tool): Tool {
  return tool.needs3d === true ? { ...tool, isOff: true, whyOff: "needs 3D" } : tool;
}

function viewTools({ homes: { mode, changeMode }, painting }: Parts): Tool[] {
  const show = (next: ViewMode) => (): void => {
    painting.stopChoosing();
    changeMode(next);
  };
  return [
    {
      label: "Plan",
      words: "Plan",
      shortcut: "1",
      ...(mode !== "plan" && { otherShortcut: BACK_AND_FORTH }),
      Icon: PlanIcon,
      isOn: mode === "plan",
      use: show("plan"),
    },
    {
      label: "Model",
      words: "Model",
      shortcut: "2",
      Icon: ModelIcon,
      isOn: mode === "model",
      needs3d: true,
      use: show("model"),
    },
    {
      label: "Walk",
      words: "Walk",
      shortcut: "3",
      ...(mode === "plan" && { otherShortcut: BACK_AND_FORTH }),
      Icon: WalkIcon,
      isOn: mode === "walk",
      needs3d: true,
      use: show("walk"),
    },
  ];
}

function historyTools({ homes, painting, say }: Parts): Tool[] {
  const step = (take: () => string | null) => (): void => {
    painting.stopAsking();
    const words = take();
    if (words !== null) {
      say(words);
    }
  };
  return [
    { label: "Undo", shortcut: "Command+Z", Icon: UndoIcon, isOff: !homes.canUndo, use: step(homes.undo) },
    {
      label: "Redo",
      shortcut: "Command+Shift+Z",
      otherShortcut: "Control+Y",
      Icon: RedoIcon,
      isOff: !homes.canRedo,
      use: step(homes.redo),
    },
  ];
}

function homeTools({ homes, settings, panel, painting, arranging }: Parts): Tool[] {
  const { daylight, furnishing } = settings;
  const isHandFull = homes.mode === "walk" && inHandOf(arranging) !== null;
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
          needs3d: true,
          ...opening("time"),
        },
      ]
    : [];
  return [
    {
      label: "Furniture",
      shortcut: "F",
      Icon: FurnitureIcon,
      isOn: furnishing.isFurnished,
      use: () => furnishing.changeFurnished(!furnishing.isFurnished),
    },
    addTool(homes.mode, opening("add")),
    drawTool(homes, panel, opening("draw")),
    { label: "Design with AI", shortcut: null, Icon: DesignIcon, ...opening("design") },
    {
      label: "Paint",
      shortcut: null,
      heldKey: homes.mode === "walk" ? "E" : null,
      ...(homes.mode === "plan" && { isOff: true, whyOff: "in Model or Walk" }),
      Icon: PaintIcon,
      isOn: painting.isOn && homes.mode !== "plan",
      needs3d: true,
      use: painting.toggle,
    },
    { label: "Rooms", shortcut: isHandFull ? null : "R", Icon: RoomsIcon, ...opening("rooms") },
    ...time,
    { label: "Assistant", shortcut: "T", Icon: AssistantIcon, ...opening("assistant") },
    { label: "Settings", shortcut: null, Icon: SettingsIcon, ...opening("settings") },
  ];
}

function addTool(mode: ViewMode, { opens, use }: Pick<Tool, "opens" | "use">): Tool {
  const tool = { label: "Add furniture", shortcut: null, Icon: AddIcon, needsMouse: true, use };
  return mode === "model" ? { ...tool, isOff: true, whyOff: "in Plan or Walk" } : { ...tool, ...(opens && { opens }) };
}

function drawTool({ mode, changeMode }: Homes, panel: OpenPanel, { opens, use }: Pick<Tool, "opens" | "use">): Tool {
  const tool = { label: "Change rooms", shortcut: null, Icon: DrawIcon };
  if (mode === "plan") {
    return { ...tool, use, ...(opens && { opens }) };
  }
  return {
    ...tool,
    use: () => {
      changeMode("plan");
      panel.open("draw");
    },
  };
}

function photoTools({ panel, painting, photo, graphics }: Parts): Tool[] {
  const instead = (open: () => void) => (): void => {
    panel.close();
    painting.stopChoosing();
    open();
  };
  return [
    {
      label: "Take a photo",
      shortcut: "P",
      Icon: CameraIcon,
      needs3d: true,
      ...(graphics.isLoading && { isOff: true, whyOff: "once the home is there" }),
      use: instead(photo.onTake),
    },
    { label: "Saved photos", shortcut: null, Icon: AlbumIcon, use: instead(photo.onOpenAlbum) },
  ];
}
