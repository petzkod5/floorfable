import type { ReactNode } from "react";

export function PaintSwitch({ on, onToggle }: { on: boolean; onToggle: () => void }): ReactNode {
  return (
    <button type="button" role="switch" aria-checked={on} className="stage-toggle" onClick={onToggle}>
      Paint walls
    </button>
  );
}
