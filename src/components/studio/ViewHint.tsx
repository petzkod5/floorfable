import type { ReactNode } from "react";

import type { Editor } from "../stage/edit/editing.ts";
import type { ViewMode } from "../stage/view-mode.ts";

type Hint = { withKeys: string; withTouch: string; whileFocused?: { on: string; text: string }[] };

const PLAN: Hint = {
  withKeys:
    "Drag yourself or the furniture, drag a dot to turn, hold Alt to snap to a wall, click stairs to change floors",
  withTouch: "Drag to move, tap stairs to change floors",
  whileFocused: [
    {
      on: "on-you",
      text: "Walk with W A S D or the arrow keys, press Tab for the furniture, Esc and then Tab to leave",
    },
    {
      on: "on-piece",
      text: "Move it with the arrow keys, turn it with , or . and remove it with Delete, press Enter for its buttons, Esc to let go",
    },
    { on: "on-tiles", text: "Press Enter to put a piece in the nearest free place in your room" },
  ],
};
const ADDING: Hint = {
  ...PLAN,
  withKeys:
    "Pick a piece and click the plan, hold Shift to place more, press , or . to turn it, hold Alt to snap to a wall",
};
const LOOKING: Record<ViewMode, Hint> = {
  plan: PLAN,
  model: { withKeys: "Drag to turn, scroll to zoom", withTouch: "Drag to turn, pinch to zoom" },
  walk: {
    withKeys:
      "Click to look around, move with W A S D or the arrow keys, hold Shift to run, hold E to paint, press M for the plan",
    withTouch: "Drag to look around, walk with the arrows",
  },
};
const CHOOSING: Record<ViewMode, Hint> = {
  plan: PLAN,
  model: { withKeys: "Click an inside wall to paint it", withTouch: "Tap an inside wall to paint it" },
  walk: { withKeys: "Hold E to choose a color", withTouch: "Tap a wall or ceiling to paint it" },
};
const PAINTING: Record<ViewMode, Hint> = {
  plan: PLAN,
  model: {
    withKeys: "Click any inside wall to paint it. Right-click for actions. Esc puts the paint away.",
    withTouch: "Tap any inside wall to paint it",
  },
  walk: {
    withKeys: "Click to paint what you're looking at. Hold E for another color. Esc frees the mouse.",
    withTouch: "Tap a wall, ceiling or frame to paint it",
  },
};
const OUTSIDE = "Pick a floor to paint its walls";

type ViewHintProps = { mode: ViewMode; editor: Editor | null; isOutside: boolean; isAdding: boolean };

export function ViewHint({ mode, editor, isOutside, isAdding }: ViewHintProps): ReactNode {
  const { withKeys, withTouch, whileFocused = [] } = isAdding ? ADDING : hintsFor(editor)[mode];
  return (
    <p className="hint">
      {isOutside && editor?.isOn === true ? (
        OUTSIDE
      ) : (
        <>
          <span className="with-keys">{withKeys}</span>
          {whileFocused.map(({ on, text }) => (
            <span key={on} className={on}>
              {text}
            </span>
          ))}
          <span className="with-touch">{withTouch}</span>
        </>
      )}
    </p>
  );
}

function hintsFor(editor: Editor | null): Record<ViewMode, Hint> {
  if (editor?.isOn !== true) {
    return LOOKING;
  }
  return editor.paint ? PAINTING : CHOOSING;
}
