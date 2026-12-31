import type { ReactNode } from "react";

import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import { useDismiss } from "../../use-dismiss.ts";
import type { Place } from "./editing.ts";

type PopoverProps = {
  label: string;
  place: Place | null;
  isAside?: boolean;
  onClose: () => void;
  onEscape?: () => void;
  children: ReactNode;
};

export function Popover({ label, place, isAside = false, onClose, onEscape, children }: PopoverProps): ReactNode {
  const box = useDismiss(true, onClose, onEscape);
  useBorrowedFocus(box, true);
  return (
    <div className="popover-layer">
      <div
        ref={box}
        className={place ? "panel popover" : `panel popover ${isAside ? "aside" : "centered"}`}
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        style={place ? { translate: `${keepIn(place.left, "100cqw")} ${keepIn(place.top, "100cqh")}` } : undefined}
      >
        {children}
      </div>
    </div>
  );
}

function keepIn(at: number, all: string): string {
  return `clamp(12px, ${at + 4}px, calc(${all} - 100% - 12px))`;
}
