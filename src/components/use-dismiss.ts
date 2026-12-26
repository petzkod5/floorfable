import { useEffect, useRef } from "react";
import type { RefObject } from "react";

export function useDismiss(
  isOpen: boolean,
  onDismiss: () => void,
  onEscape = onDismiss,
): RefObject<HTMLDivElement | null> {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function dismissOutside({ target }: PointerEvent): void {
      if (target instanceof Node && box.current?.contains(target) !== true) {
        onDismiss();
      }
    }
    function dismissOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape") {
        event.stopPropagation();
        onEscape();
      }
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [isOpen, onDismiss, onEscape]);

  return box;
}
