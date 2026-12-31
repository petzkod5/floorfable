import { isStarter } from "../../../lib/home/starter-home.ts";
import { ModelIcon, PlanIcon, RedoIcon, UndoIcon, WalkIcon } from "../../Icons.tsx";
import type { ViewMode } from "../../stage/view-mode.ts";
import { AssistantIcon } from "../assistant/AssistantIcon.tsx";
import { DesignIcon } from "../design/DesignIcon.tsx";
import { buildingTools } from "./building-tools.ts";
import { decoratingTools } from "./decorating-tools.ts";
import { floorTools } from "./floor-tools.ts";
import type { FloorTools } from "./floor-tools.ts";
import { lookTools } from "./look-tools.ts";
import { withoutSingleKeys } from "./shortcuts.ts";
import { opening } from "./tool-parts.ts";
import type { ToolParts } from "./tool-parts.ts";
import type { Tool } from "./tool.ts";

const BACK_AND_FORTH = "M";

export type ToolKey =
  | ViewMode
  | "undo"
  | "redo"
  | keyof ReturnType<typeof buildingTools>
  | keyof ReturnType<typeof decoratingTools>
  | keyof ReturnType<typeof helpers>
  | keyof ReturnType<typeof lookTools>;
export type Toolbox = (key: ToolKey) => Tool;
export type StudioTools = { toolbox: Toolbox; all: Tool[]; floors: FloorTools };

export function studioTools(parts: ToolParts): StudioTools {
  const tools: Record<ToolKey, Tool> = {
    ...viewTools(parts),
    ...historyTools(parts),
    ...buildingTools(parts),
    ...decoratingTools(parts),
    ...helpers(parts),
    ...lookTools(parts),
  };
  return {
    toolbox: (key) => asPossible(tools[key], parts),
    all: Object.values(tools).map((tool) => asPossible(tool, parts)),
    floors: floorTools(parts),
  };
}

function asPossible(tool: Tool, { graphics, settings, homes, panel }: ToolParts): Tool {
  if (tool.needs3d === true && panel.name === "draw" && isStarter(homes.home)) {
    return { ...tool, isOff: true, whyOff: "Once a room is drawn" };
  }
  const withKeys = settings.hasSingleKeys ? tool : withoutSingleKeys(tool);
  const isMissing3d = tool.needs3d === true && graphics.trouble !== null;
  return isMissing3d ? { ...withKeys, isOff: true, whyOff: "Needs 3D" } : withKeys;
}

function viewTools({ homes: { mode, changeMode }, painting }: ToolParts): Record<ViewMode, Tool> {
  const show = (next: ViewMode): Pick<Tool, "isOn" | "use"> => ({
    isOn: mode === next,
    use: () => {
      painting.stopChoosing();
      changeMode(next);
    },
  });
  const byNumber = (key: string): string | null => (mode === "walk" ? null : key);
  return {
    plan: {
      label: "Plan",
      detail: "The floor plan, from straight above",
      shortcut: byNumber("1"),
      ...(mode !== "plan" && { otherShortcut: BACK_AND_FORTH }),
      Icon: PlanIcon,
      ...show("plan"),
    },
    model: {
      label: "Model",
      detail: "The whole home, from outside",
      shortcut: byNumber("2"),
      Icon: ModelIcon,
      needs3d: true,
      ...show("model"),
    },
    walk: {
      label: "Walk",
      detail: "Inside, at eye level",
      shortcut: byNumber("3"),
      ...(mode === "plan" && { otherShortcut: BACK_AND_FORTH }),
      Icon: WalkIcon,
      needs3d: true,
      ...show("walk"),
    },
  };
}

function historyTools({ homes, painting, say }: ToolParts): Record<"undo" | "redo", Tool> {
  const step = (take: () => string | null) => (): void => {
    painting.stopAsking();
    const words = take();
    if (words !== null) {
      say(words);
    }
  };
  return {
    undo: {
      label: "Undo",
      detail: "Take back the last change",
      shortcut: "Command+Z",
      Icon: UndoIcon,
      isOff: !homes.canUndo,
      whyOff: "Nothing to undo yet",
      use: step(homes.undo),
    },
    redo: {
      label: "Redo",
      detail: "Bring it back again",
      shortcut: "Command+Shift+Z",
      otherShortcut: "Control+Y",
      Icon: RedoIcon,
      isOff: !homes.canRedo,
      whyOff: "Nothing to redo",
      use: step(homes.redo),
    },
  };
}

function helpers(parts: ToolParts): Record<"assistant" | "design", Tool> {
  return {
    assistant: {
      label: "Assistant",
      detail: "Say what you'd like changed",
      also: "ask ai claude chat help",
      shortcut: "T",
      Icon: AssistantIcon,
      ...opening(parts, "assistant"),
    },
    design: {
      label: "Design",
      detail: "Answer a few questions and get your home furnished",
      also: "ai furnish style budget",
      shortcut: null,
      Icon: DesignIcon,
      ...opening(parts, "design"),
    },
  };
}
