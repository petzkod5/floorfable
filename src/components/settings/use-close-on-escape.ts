import { useEffect, useRef } from "react";
import type { RefObject } from "react";

type Closable = { box: RefObject<HTMLDivElement | null>; toggle: RefObject<HTMLButtonElement | null> };

export function useCloseOnEscape(isOpen: boolean, onClose: () => void): Closable {
  const box = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape" && box.current?.contains(document.activeElement) === true) {
        event.stopPropagation();
        onClose();
        toggle.current?.focus();
      }
    }
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isOpen, onClose]);

  return { box, toggle };
}
