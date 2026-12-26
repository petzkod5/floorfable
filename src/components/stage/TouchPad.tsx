import { invalidate } from "@react-three/fiber";
import type { ReactNode } from "react";

import { ChevronIcon } from "../Icons.tsx";
import { rememberDeed } from "../used-hints.ts";
import type { EntryRef } from "./entry.ts";
import type { HeldActions, WalkAction } from "./walk-actions.ts";

type PadButton = { action: WalkAction; label: string };

const BUTTONS: PadButton[] = [
  { action: "forward", label: "Walk forward" },
  { action: "left", label: "Step left" },
  { action: "back", label: "Walk back" },
  { action: "right", label: "Step right" },
];

export function TouchPad({ held, entry }: { held: HeldActions; entry: EntryRef }): ReactNode {
  return (
    <div className="touch-pad">
      {BUTTONS.map(({ action, label }) => (
        <button
          key={action}
          type="button"
          aria-label={label}
          className={action}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            entry.current.skip = true;
            held.current.add(action);
            rememberDeed("walk");
            invalidate();
          }}
          onLostPointerCapture={() => {
            held.current.delete(action);
            invalidate();
          }}
          onContextMenu={(event) => event.preventDefault()}
        >
          <ChevronIcon />
        </button>
      ))}
    </div>
  );
}
