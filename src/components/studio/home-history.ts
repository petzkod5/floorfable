import type { Change, Refusal } from "../../lib/actions/action.ts";
import { changeHome } from "../../lib/actions/perform.ts";
import type { UndoableCall } from "../../lib/actions/perform.ts";
import { haveSameFloors } from "../../lib/home/home.ts";
import type { HomeContent } from "../../lib/home/home.ts";
import { looksTheSame, mergeContent } from "../../lib/home/merge-homes.ts";
import type { Units } from "../../lib/plan/units.ts";
import { keepShown, putContentIn } from "./home.ts";
import type { Home } from "./home.ts";

export type HomeEdit = UndoableCall & { words?: string; units?: Units };
type StepName = Pick<Change, "words" | "storey">;
type Step = StepName & { before: HomeContent; after: HomeContent; message?: string };
export type HomeHistory = { home: Home; past: Step[]; future: Step[] };

const MOST_STEPS = 100;
const WHAT_A_MESSAGE_DID = "what the assistant did";

export function openHome(home: Home): HomeHistory {
  return { home, past: [], future: [] };
}

export function editHome(history: HomeHistory, edit: HomeEdit): { history: HomeHistory; refusal: Refusal | null } {
  const outcome = changeHome(history.home, edit, edit.units);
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

export function addStepOfMessage(
  history: HomeHistory,
  after: Home,
  { words, storey, message }: StepName & { message: string },
): HomeHistory {
  const { home, past } = history;
  const started = past.findLastIndex((step) => step.message === message);
  const mine = past[started];
  if (!mine || haveSameContent(home, after)) {
    const added = addStep(history, after, { words, storey });
    const last = added.past.at(-1);
    return last && added.past !== past ? { ...added, past: [...added.past.slice(0, -1), { ...last, message }] } : added;
  }
  const byHand = withoutMessage(home, mine, past.slice(started + 1));
  const whole = {
    words: WHAT_A_MESSAGE_DID,
    storey: storey === mine.storey ? storey : null,
    message,
    before: byHand.at(-1)?.after ?? mine.before,
    after: contentOf(after),
  };
  const changed = byHand.filter((step) => !looksTheSame(home, step.before, step.after));
  return { home: after, past: [...past.slice(0, started), ...changed, whole], future: [] };
}

function withoutMessage(home: Home, message: Step, steps: Step[]): Step[] {
  let { before } = message;
  return steps.map((step) => {
    const after = mergeContent(home, { base: message.after, ours: message.before, theirs: step.after });
    const moved = { ...step, before, after };
    before = after;
    return moved;
  });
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

function contentOf({ floors, roof, paint, flooring }: Home): HomeContent {
  return { floors, roof, paint, flooring };
}

function haveSameContent(first: Home, second: Home): boolean {
  return (
    haveSameFloors(first, second) &&
    first.roof === second.roof &&
    first.paint === second.paint &&
    first.flooring === second.flooring
  );
}
