import { useCallback, useState } from "react";
import type { ReactNode } from "react";

import { useDismiss } from "./use-dismiss.ts";

type PopupButtonProps = {
  look: string;
  label: string;
  place: "above" | "below-end";
  renderFace: () => ReactNode;
  renderContent: (close: () => void) => ReactNode;
};

export function PopupButton({ look, label, place, renderFace, renderContent }: PopupButtonProps): ReactNode {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  const box = useDismiss(isOpen, close);
  return (
    <div ref={box} className="popup-holder">
      <button
        type="button"
        className={look}
        aria-label={label}
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
      >
        {renderFace()}
      </button>
      {isOpen && (
        <div className={`panel popup ${place}`} role="group" aria-label={label}>
          {renderContent(close)}
        </div>
      )}
    </div>
  );
}
