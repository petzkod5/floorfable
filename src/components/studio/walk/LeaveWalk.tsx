import { useRef } from "react";
import type { ReactNode } from "react";

import { ChevronIcon } from "../../Icons.tsx";
import { useMouseHeld } from "../../stage/edit/use-mouse-held.ts";
import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";

export function LeaveWalk({ onLeave }: { onLeave: () => void }): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  const isMouseHeld = useMouseHeld();
  useFocusHeir(button, MODE_IN_USE);
  return (
    <button ref={button} type="button" className="leave-walk" hidden={isMouseHeld} onClick={onLeave}>
      <ChevronIcon />
      Leave
      <kbd>Esc</kbd>
    </button>
  );
}
