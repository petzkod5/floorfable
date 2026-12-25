import { useEffectEvent, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { markOf } from "./mark-held.ts";

type PlanFocus = {
  board: RefObject<HTMLElement | null>;
  person: RefObject<HTMLElement | null>;
  chosen: string | null;
  added: string | null;
};

export function usePlanFocus({ board, person, chosen, added }: PlanFocus): void {
  const lender = useRef<HTMLElement | null>(null);
  const before = useRef<string | null>(null);

  const moveFocus = useEffectEvent((next: string | null) => {
    const focused = document.activeElement;
    const isOnPlan = hasNoFocus() || holds(board.current, focused);
    const isBorrowed = !isOnPlan && next !== null && next === added;
    if (isOnPlan || isBorrowed) {
      const mark = next === null ? ownerOf(lender.current, person.current) : markOf(board, next);
      mark?.focus({ preventScroll: true });
    }
    lender.current = isBorrowed && focused instanceof HTMLElement ? focused : null;
  });

  useLayoutEffect(() => {
    const active = chosen === null ? person.current : markOf(board, chosen);
    if (active) {
      active.tabIndex = 0;
    }
    if (chosen !== before.current) {
      moveFocus(chosen);
    }
    before.current = chosen;
    return () => {
      if (active) {
        active.tabIndex = -1;
      }
    };
  }, [board, person, chosen]);
}

function ownerOf(lender: HTMLElement | null, person: HTMLElement | null): HTMLElement | null {
  return lender?.checkVisibility() === true ? lender : person;
}

function hasNoFocus(): boolean {
  return document.activeElement === document.body;
}

function holds(board: HTMLElement | null, focused: Element | null): boolean {
  return board?.contains(focused) === true;
}
