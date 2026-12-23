import type { ReactNode } from "react";

import type { ViewMode } from "../stage/view-mode.ts";

export function PaintHint({ mode }: { mode: ViewMode }): ReactNode {
  if (mode === "model") {
    return (
      <>
        <span className="with-keys">Click an inside wall to paint it. Drag to turn, scroll to zoom.</span>
        <span className="with-touch">Tap an inside wall to paint it. Drag to turn, pinch to zoom.</span>
      </>
    );
  }
  return (
    <>
      <span className="with-keys">
        Click a wall to paint it. Drag to look around, and move with W A S D or the arrow keys. Esc leaves.
      </span>
      <span className="with-touch">Tap a wall to paint it. Drag to look around. Walk with the arrows.</span>
    </>
  );
}
