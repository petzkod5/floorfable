import { useEffect, useEffectEvent, useRef } from "react";
import type { RefObject } from "react";

import type { Climb } from "../../../lib/house/climbs.ts";
import { hasModifier, isPointed } from "../../keys.ts";
import { partUnder } from "./shapes.ts";
import type { Hand } from "./use-hand.ts";

type PlanKeys = {
  person: RefObject<HTMLElement | null>;
  hand: Hand;
  climbs: Climb[];
  tour: () => string[];
  onTakeStairs: (climb: Climb) => void;
};

const TO_ACT = new Set(["Enter", " "]);

export function usePlanKeys(board: RefObject<HTMLElement | null>, plan: PlanKeys): void {
  const isLeaving = useRef(false);

  function goOn(event: KeyboardEvent): void {
    const next = stopAfter(event, plan);
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    if (next === null) {
      plan.hand.letGo();
    } else {
      plan.hand.choose(next);
    }
  }

  function act(event: Event): boolean {
    const { piece, climb: index } = partUnder(event);
    const climb = plan.climbs[Number(index)];
    if (climb) {
      plan.person.current?.focus({ preventScroll: true });
      plan.onTakeStairs(climb);
    } else if (piece !== undefined) {
      plan.hand.choose(piece);
      board.current?.querySelector<HTMLElement>(".plan-tools button")?.focus();
    }
    return climb !== undefined || piece !== undefined;
  }

  const press = useEffectEvent((event: KeyboardEvent) => {
    const { key, repeat } = event;
    if (hasModifier(event) || key === "Shift") {
      return;
    }
    if (key === "Tab" && !isLeaving.current) {
      goOn(event);
      return;
    }
    isLeaving.current = key === "Escape";
    if (TO_ACT.has(key) && !repeat && act(event)) {
      event.preventDefault();
    }
  });
  const click = useEffectEvent((event: MouseEvent) => {
    if (!isPointed(event)) {
      act(event);
    }
  });

  const arrive = useEffectEvent(({ relatedTarget }: FocusEvent) => {
    if (relatedTarget instanceof Element && board.current?.contains(relatedTarget) === false) {
      isLeaving.current = false;
    }
  });

  useEffect(() => {
    const { current } = board;
    const listeners = new AbortController();
    const { signal } = listeners;
    current?.addEventListener("keydown", (event) => press(event), { signal });
    current?.addEventListener("click", (event) => click(event), { signal });
    current?.addEventListener("focusin", (event) => arrive(event), { signal });
    return () => listeners.abort();
  }, [board]);
}

function stopAfter(event: KeyboardEvent, { hand, person, tour }: PlanKeys): string | null | undefined {
  const { piece } = partUnder(event);
  const isOnFloor = event.target === person.current || event.target === event.currentTarget;
  if (hand.isAdding || (piece === undefined && !isOnFloor)) {
    return undefined;
  }
  const stops = [null, ...tour()];
  return stops[stops.indexOf(piece ?? null) + (event.shiftKey ? -1 : 1)];
}
