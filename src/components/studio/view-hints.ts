import type { Editor } from "../stage/edit/editing.ts";
import type { ViewMode } from "../stage/view-mode.ts";
import type { Deed } from "../used-hints.ts";

type Hint = { text: string; until: Deed[]; whileFocused: { on: string; text: string }[] };
type Situation = {
  mode: ViewMode;
  editor: Editor | null;
  isOutside: boolean;
  isAdding: boolean;
  isTouch: boolean;
  hasFurniture: boolean;
  hasStairs: boolean;
  hasSingleKeys: boolean;
  hasButtons: boolean;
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

const PAINTING_WITHOUT_E: Record<"choosing" | "painting", string> = {
  choosing: "Esc frees the mouse. Switch Paint off and on to choose a color",
  painting: "Click to paint what you're looking at. Esc frees the mouse.",
};

export function hintFor(now: Situation): Hint {
  const { mode, editor, isTouch } = now;
  const isPainting = editor !== null && editor.paint !== null;
  if (mode === "plan") {
    return { ...(now.isAdding ? adding() : arranging(now)), whileFocused: withKeys(now) };
  }
  if (editor?.isOn === true) {
    const text = now.isOutside ? "Pick a floor to paint its walls" : aboutPaint(now, mode, isPainting);
    return { text, until: [], whileFocused: [keysFor(now, isPainting)] };
  }
  return { ...(mode === "walk" ? walking(isTouch) : turning(isTouch)), whileFocused: [keysFor(now, false)] };
}

function aboutPaint({ isTouch, hasSingleKeys }: Situation, mode: "model" | "walk", isPainting: boolean): string {
  if (mode === "walk" && !isTouch && !hasSingleKeys) {
    return PAINTING_WITHOUT_E[isPainting ? "painting" : "choosing"];
  }
  return (isPainting ? PAINTING : CHOOSING)[mode][isTouch ? "touch" : "mouse"];
}

function keysFor(now: Situation, isPainting: boolean): Hint["whileFocused"][number] {
  const toPaint = "pick a wall from the list and press Enter";
  const text =
    now.mode === "walk"
      ? `Look around with J L I K, ${isPainting ? toPaint : "walk with W A S D"}`
      : `${howToTurn(now)}${isPainting ? `. To paint, ${toPaint}` : ""}`;
  return { on: "with-keys", text };
}

function howToTurn({ hasSingleKeys, hasButtons }: Situation): string {
  if (hasSingleKeys) {
    return "Turn the home with J L I K, zoom with + and −";
  }
  return hasButtons ? "Turn the home with the buttons at the left" : "Settings has buttons to turn the home";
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
    text: "Drag a piece onto the plan, or click it and then the plan. Hold Shift to place more, press comma or period to turn it, hold Alt to snap to a wall. Cabinets and kitchen appliances line up by themselves, and Alt turns that off",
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
      ? "Drag yourself or the furniture, drag a dot to turn, hold Alt to snap to a wall, or to move a cabinet or an appliance freely"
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
