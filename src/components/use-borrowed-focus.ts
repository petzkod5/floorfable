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
      borrower?.focus({ preventScroll: true });
    }
    const usual = usualLender?.current;
    return () => {
      if (holdsFocus(borrower) || findFocused() === null) {
        const canReturn = lender.current?.checkVisibility() === true;
        (canReturn ? lender.current : usual)?.focus();
      }
    };
  }, [box, isOpen, usualLender]);
}

export function useLostFocus(box: Box): void {
  useEffect(() => {
    if (findFocused() === null) {
      box.current?.focus({ preventScroll: true });
    }
  }, [box]);
}

export function findFocused(): HTMLElement | null {
  const { activeElement, body } = document;
  return activeElement instanceof HTMLElement && activeElement !== body ? activeElement : null;
}

function holdsFocus(box: HTMLElement | null): boolean {
  return box?.contains(document.activeElement) === true;
}
