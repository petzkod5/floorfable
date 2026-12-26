import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

type Box = RefObject<HTMLElement | null>;

export function useBorrowedFocus(box: Box, isOpen: boolean, usualLender?: Box): void {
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
    const usual = usualLender?.current;
    borrower?.focus({ preventScroll: true });
    return () => {
      if (holdsFocus(borrower) || findFocused() === null) {
        const canReturn = lender.current?.checkVisibility() === true;
        (canReturn ? lender.current : usual)?.focus({ preventScroll: true });
      }
    };
  }, [box, isOpen, usualLender]);
}

export function findFocused(): HTMLElement | null {
  const { activeElement, body } = document;
  return activeElement instanceof HTMLElement && activeElement !== body ? activeElement : null;
}

function holdsFocus(box: HTMLElement | null): boolean {
  return box?.contains(document.activeElement) === true;
}
