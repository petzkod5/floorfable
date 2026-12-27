import type { Change, Refusal } from "../../lib/actions/action.ts";
import { changeHome } from "../../lib/actions/perform.ts";
import type { UndoableCall } from "../../lib/actions/perform.ts";
import { haveSameFloors } from "../../lib/home/home.ts";
import type { HomeContent } from "../../lib/home/home.ts";
import { keepShown, putContentIn } from "./home.ts";
import type { Home } from "./home.ts";

export type HomeEdit = UndoableCall & { words?: string };
type StepName = Pick<Change, "words" | "storey">;
type Step = StepName & { before: HomeContent; after: HomeContent };
export type HomeHistory = { home: Home; past: Step[]; future: Step[] };

const MOST_STEPS = 100;

export function openHome(home: Home): HomeHistory {
  return { home, past: [], future: [] };
}

export function editHome(history: HomeHistory, edit: HomeEdit): { history: HomeHistory; refusal: Refusal | null } {
  const outcome = changeHome(history.home, edit);
  if (outcome.refusal) {
    return { history, refusal: outcome.refusal };
  }
  const { words, storey } = outcome.change;
  const after = keepShown(history.home, outcome.home);
  return { history: addStep(history, after, { words: edit.words ?? words, storey }), refusal: null };
}

export function addStep(history: HomeHistory, after: Home, { words, storey }: StepName): HomeHistory {
  const before = history.home;
  if (haveSameContent(before, after)) {
    return { ...history, home: after };
  }
  const step = { words, storey, before: contentOf(before), after: contentOf(after) };
  return { home: after, past: [...history.past, step].slice(-MOST_STEPS), future: [] };
}

export function undoStep({ home, past, future }: HomeHistory): HomeHistory {
  const step = past.at(-1);
  return step
    ? { home: putContentIn(home, step.before), past: past.slice(0, -1), future: [...future, step] }
    : { home, past, future };
}

export function redoStep({ home, past, future }: HomeHistory): HomeHistory {
  const step = future.at(-1);
  return step
    ? { home: putContentIn(home, step.after), past: [...past, step], future: future.slice(0, -1) }
    : { home, past, future };
}

export function describeStep({ words, storey }: Step, { floors, shown }: Home): string {
  const floor = floors.find((one) => one.storey === storey);
  const isInView = shown !== null && floors[shown] === floor;
  return floor && floors.length > 1 && !isInView ? `${words} (${floor.name})` : words;
}

function contentOf({ floors, roof, paint }: Home): HomeContent {
  return { floors, roof, paint };
}

function haveSameContent(first: Home, second: Home): boolean {
  return haveSameFloors(first, second) && first.roof === second.roof && first.paint === second.paint;
}
