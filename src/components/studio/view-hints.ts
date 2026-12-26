import type { Editor } from "../stage/edit/editing.ts";
import type { ViewMode } from "../stage/view-mode.ts";
import type { Deed } from "../used-hints.ts";

export type Hint = { text: string; until: Deed[]; whileFocused: { on: string; text: string }[] };
export type Situation = {
  mode: ViewMode;
  editor: Editor | null;
  isOutside: boolean;
  isAdding: boolean;
  isTouch: boolean;
  hasFurniture: boolean;
  hasStairs: boolean;
};
type Wording = Record<"mouse" | "touch", string>;

const CHOOSING: Record<"model" | "walk", Wording> = {
  model: { mouse: "Click an inside wall to paint it", touch: "Tap an inside wall to paint it" },
  walk: { mouse: "Hold E to choose a color", touch: "Tap a wall or ceiling to paint it" },
};
const PAINTING: Record<"model" | "walk", Wording> = {
  model: {
    mouse: "Click any inside wall to paint it. Right-click for actions. Esc puts the paint away.",
    touch: "Tap any inside wall to paint it",
  },
  walk: {
    mouse: "Click to paint what you're looking at. Hold E for another color. Esc frees the mouse.",
    touch: "Tap a wall, ceiling or frame to paint it",
  },
};

export function hintFor(now: Situation): Hint {
  const { mode, editor, isTouch } = now;
  if (mode === "plan") {
    return { ...(now.isAdding ? adding() : arranging(now)), whileFocused: withKeys(now) };
  }
  if (editor?.isOn === true) {
    const wording = (editor.paint ? PAINTING : CHOOSING)[mode];
    const text = now.isOutside ? "Pick a floor to paint its walls" : wording[isTouch ? "touch" : "mouse"];
    return { text, until: [], whileFocused: [keysFor(mode, editor.paint !== null)] };
  }
  return { ...(mode === "walk" ? walking(isTouch) : turning(isTouch)), whileFocused: [keysFor(mode, false)] };
}

function keysFor(mode: "model" | "walk", isPainting: boolean): Hint["whileFocused"][number] {
  const text =
    mode === "walk"
      ? `Look around with J L I K, ${isPainting ? "pick a wall from the list and press Enter" : "walk with W A S D"}`
      : `Turn the home with J L I K, zoom with + and −${isPainting ? ", pick a wall from the list and press Enter" : ""}`;
  return { on: "with-keys", text };
}

type ViewHint = Omit<Hint, "whileFocused">;

function turning(isTouch: boolean): ViewHint {
  return { text: `Drag to turn, ${isTouch ? "pinch" : "scroll"} to zoom`, until: ["orbit", "zoom"] };
}

function walking(isTouch: boolean): ViewHint {
  const text = isTouch ? "Drag to look around, walk with the arrows" : "Click to look around, W A S D to move";
  return { text, until: ["look", "walk"] };
}

function adding(): ViewHint {
  return {
    text: "Drag a piece onto the plan, or click it and then the plan. Hold Shift to place more, press comma or period to turn it, hold Alt to snap to a wall",
    until: ["place-piece", "turn-piece"],
  };
}

function arranging({ isTouch, hasFurniture, hasStairs }: Situation): ViewHint {
  if (isTouch) {
    return hasStairs
      ? { text: "Drag to move, tap stairs to change floors", until: ["drag", "take-stairs"] }
      : { text: "Drag to move", until: ["drag"] };
  }
  const parts = [
    hasFurniture
      ? "Drag yourself or the furniture, drag a dot to turn, hold Alt to snap to a wall"
      : "Drag yourself, drag the white dot to turn",
    ...(hasStairs ? ["click stairs to change floors"] : []),
  ];
  return { text: parts.join(", "), until: ["drag", "turn"] };
}

function withKeys({ hasFurniture }: Situation): Hint["whileFocused"] {
  const walk = "Walk with W A S D or the arrow keys, press";
  return [
    { on: "on-you", text: `${walk} ${hasFurniture ? "Tab for the furniture, " : ""}Esc and then Tab to leave` },
    {
      on: "on-piece",
      text: "Move it with the arrow keys, turn it with comma or period and remove it with Delete, press Enter for its buttons, Esc to let go",
    },
    { on: "on-tiles", text: "Press Enter to put a piece in the nearest free place in your room" },
  ];
}
