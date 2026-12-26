import type { RefObject } from "react";

import type { Arranging } from "./arranging.ts";
import { useHeadingWords } from "./use-heading-words.ts";
import { usePlanFocus } from "./use-plan-focus.ts";
import { usePlanKeys } from "./use-plan-keys.ts";
import { takeStairs, useSteering } from "./use-steering.ts";
import type { Steering } from "./use-steering.ts";

type PlanControls = {
  person: RefObject<HTMLElement | null>;
  arranging: Arranging | null;
  tour: () => string[];
  steering: Steering;
  onSay: (text: string) => void;
};

export function usePlanControls(board: RefObject<HTMLElement | null>, controls: PlanControls): void {
  const { person, arranging, tour, steering, onSay } = controls;
  const { hand, climbs, poses } = steering;
  useSteering(board, steering);
  usePlanFocus({ board, person, chosen: hand.piece?.id ?? null, added: arranging?.added ?? null });
  usePlanKeys(board, { person, hand, climbs, tour, onTakeStairs: (climb) => takeStairs(steering, climb) });
  useHeadingWords(person, poses, onSay);
}
