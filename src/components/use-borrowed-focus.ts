import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

export function useBorrowedFocus(box: RefObject<HTMLElement | null>, isOpen: boolean): void {
  const lender = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (isOpen && !holdsFocus(box.current)) {
      lender.current = findFocused();
    }
  }, [box, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const borrower = box.current;
    if (!holdsFocus(borrower)) {
      lender.current = findFocused() ?? lender.current;
    }
    borrower?.focus({ preventScroll: true });
    return () => {
      if (holdsFocus(borrower) || findFocused() === null) {
        lender.current?.focus({ preventScroll: true });
      }
    };
  }, [box, isOpen]);
}

function findFocused(): HTMLElement | null {
  const { activeElement, body } = document;
  return activeElement instanceof HTMLElement && activeElement !== body ? activeElement : null;
}

function holdsFocus(box: HTMLElement | null): boolean {
  return box?.contains(document.activeElement) === true;
}
