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
    const { hand, person, tour } = plan;
    const { piece } = partUnder(event);
    if (hand.isAdding || (piece === undefined && event.target !== person.current)) {
      return;
    }
    const stops = [null, ...tour()];
    const next = stops[stops.indexOf(piece ?? null) + (event.shiftKey ? -1 : 1)];
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    if (next === null) {
      hand.letGo();
    } else {
      hand.choose(next);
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

  useEffect(() => {
    const { current } = board;
    const listeners = new AbortController();
    const { signal } = listeners;
    current?.addEventListener("keydown", (event) => press(event), { signal });
    current?.addEventListener("click", (event) => click(event), { signal });
    return () => listeners.abort();
  }, [board]);
}
