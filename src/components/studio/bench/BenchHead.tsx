import type { ReactNode } from "react";

import { CloseIcon } from "../../Icons.tsx";
import { GripIcon, NamesIcon } from "../ToolIcons.tsx";
import { changeBench } from "./bench-place.ts";
import { useBenchDrag } from "./use-bench-drag.ts";

export function BenchHead({ hasNames, onHide }: { hasNames: boolean; onHide: () => void }): ReactNode {
  const { onPointerDown, onPointerMove, onPointerUp, onKeyDown } = useBenchDrag();
  return (
    <header>
      <button
        type="button"
        className="grip"
        aria-label="Move the tools. Drag, or use the arrow keys"
        title="Drag to move"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <GripIcon />
        <span>Tools</span>
      </button>
      <button
        type="button"
        aria-label="Show the names"
        title={hasNames ? "Icons only" : "Show the names"}
        aria-pressed={hasNames}
        onClick={() => changeBench({ hasNames: !hasNames })}
      >
        <NamesIcon />
      </button>
      <button type="button" aria-label="Hide the tools" title="Hide (H)" onClick={onHide}>
        <CloseIcon />
      </button>
    </header>
  );
}
