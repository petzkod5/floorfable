import { AddIcon, EyeIcon, FurnitureIcon, ModelIcon } from "../../Icons.tsx";
import { BACKSPLASH, PAINT, PIECE_CHANGES, PUT_AWAY } from "../../stage/edit/actions.ts";
import type { StudioAction, Wording } from "../../stage/edit/actions.ts";
import type { WheelGroup, WheelItem, WheelPlan, WheelScene } from "../../stage/edit/wheel-items.ts";
import type { Toolbox } from "../dock/studio-tools.ts";
import type { Tool } from "../dock/tool.ts";
import type { StudioParts } from "../studio-parts.ts";

type Said = Partial<Pick<Wording, "label" | "detail">> & Pick<Wording, "outcome">;

export function planWheel({ toolbox, homes }: StudioParts, hasMouse: boolean): WheelPlan {
  const others: WheelItem[] = [PAINT, waysToSee(toolbox, homes.changeMode), waysToAsk(toolbox), undoing(toolbox)];
  const adding = waysToAdd(toolbox);
  return (scene) => (hasMouse ? [scene.isHandFull ? PUT_AWAY : pieceAhead(scene), adding, ...others] : others);
}

function pieceAhead({ pieceInSight, canHaveBacksplash }: WheelScene): WheelGroup {
  return {
    label: pieceInSight === null ? "This piece" : `${pieceInSight.charAt(0).toUpperCase()}${pieceInSight.slice(1)}`,
    detail: "Move, copy, swap or remove it",
    Icon: FurnitureIcon,
    parts: canHaveBacksplash ? [BACKSPLASH, ...PIECE_CHANGES] : PIECE_CHANGES,
    isOff: pieceInSight === null,
    whyOff: "Face a piece of furniture first",
  };
}

function waysToAdd(toolbox: Toolbox): WheelGroup {
  return {
    label: "Add",
    detail: "Something new for this room",
    Icon: AddIcon,
    parts: [
      taken(toolbox("cabinets"), { detail: "Base, wall and tall ones", outcome: "choose a cabinet" }),
      taken(toolbox("appliances"), { detail: "Fridges, ranges and dishwashers", outcome: "choose an appliance" }),
      taken(toolbox("bathroom"), { detail: "Vanities, mirrors, showers, tubs", outcome: "choose a bathroom piece" }),
      taken(toolbox("simple"), { detail: "Simple pieces in any color", outcome: "choose a piece" }),
      taken(toolbox("stores"), { outcome: "search the stores" }),
    ],
  };
}

function waysToSee(toolbox: Toolbox, changeMode: StudioParts["homes"]["changeMode"]): WheelGroup {
  const leave: StudioAction = {
    label: "Leave",
    detail: "See the home from above",
    outcome: "leave the walk",
    Icon: ModelIcon,
    use: () => changeMode("model"),
  };
  return {
    label: "View",
    detail: "Rooms, photos and light",
    Icon: EyeIcon,
    parts: [
      taken(toolbox("sunlight"), { outcome: "set the sun" }),
      taken(toolbox("photo"), { detail: "Of what you see now", outcome: "take a photo" }),
      taken(toolbox("rooms"), { detail: "Go to another room", outcome: "choose a room" }),
      taken(toolbox("bare"), { detail: "With or without furniture", outcome: "show or hide the furniture" }),
      leave,
    ],
  };
}

function waysToAsk(toolbox: Toolbox): WheelGroup {
  return {
    label: "Ask AI",
    detail: "Say what you'd like",
    Icon: toolbox("design").Icon,
    parts: [
      taken(toolbox("assistant"), { outcome: "ask for something" }),
      taken(toolbox("design"), { detail: "Get the home furnished", outcome: "answer a few questions" }),
    ],
  };
}

function undoing(toolbox: Toolbox): StudioAction {
  return taken(toolbox("undo"), { outcome: "undo it" });
}

function taken({ label, detail, Icon, isOff = false, whyOff, use }: Tool, said: Said): StudioAction {
  return { label, detail, Icon, isOff, ...(whyOff !== undefined && { whyOff }), use, ...said };
}
