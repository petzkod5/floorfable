import type { ReactNode } from "react";

export function EditSwitch({ on, onToggle }: { on: boolean; onToggle: () => void }): ReactNode {
  return (
    <button type="button" role="switch" aria-checked={on} className="stage-toggle" onClick={onToggle}>
      Edit mode
    </button>
  );
}
