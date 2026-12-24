import type { ReactNode } from "react";

import type { ViewMode } from "../stage/view-mode.ts";

type Hint = { withKeys: string; withTouch: string };

const CHOOSING: Record<ViewMode, Hint> = {
  model: {
    withKeys: "Click an inside wall to change it. Drag to turn, scroll to zoom.",
    withTouch: "Tap an inside wall to change it. Drag to turn, pinch to zoom.",
  },
  walk: {
    withKeys: "Hold E for actions. Click to look with the mouse, and move with W A S D or the arrow keys.",
    withTouch: "Tap a wall or ceiling to change it. Drag to look around. Walk with the arrows.",
  },
};
const PAINTING: Record<ViewMode, Hint> = {
  model: {
    withKeys: "Click any inside wall to paint it. Right-click for actions. Esc puts the paint away.",
    withTouch: "Tap any inside wall to paint it. Drag to turn, pinch to zoom.",
  },
  walk: {
    withKeys: "Click to paint what you're looking at. Hold E for another color. Esc frees the mouse.",
    withTouch: "Tap a wall, ceiling or frame to paint it. Drag to look around.",
  },
};

type EditHintProps = { mode: ViewMode; isPainting: boolean; isOutside: boolean };

export function EditHint({ mode, isPainting, isOutside }: EditHintProps): ReactNode {
  if (isOutside) {
    return "Pick a floor to paint its walls.";
  }
  const { withKeys, withTouch } = (isPainting ? PAINTING : CHOOSING)[mode];
  return (
    <>
      <span className="with-keys">{withKeys}</span>
      <span className="with-touch">{withTouch}</span>
    </>
  );
}
