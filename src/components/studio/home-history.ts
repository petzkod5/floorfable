import { haveSameFloors, withContent } from "./home.ts";
import type { Home, HomeContent } from "./home.ts";

export type HomeEdit = { words: string; storey: number | null; apply: (now: Home) => Home };
type Step = Omit<HomeEdit, "apply"> & { before: HomeContent; after: HomeContent };
export type HomeHistory = { home: Home; past: Step[]; future: Step[] };

const MOST_STEPS = 100;

export function openHome(home: Home): HomeHistory {
  return { home, past: [], future: [] };
}

export function editHome(history: HomeHistory, { words, storey, apply }: HomeEdit): HomeHistory {
  const before = history.home;
  const after = apply(before);
  if (after.id !== before.id) {
    return openHome(after);
  }
  if (haveSameContent(before, after)) {
    return { ...history, home: after };
  }
  const step = { words, storey, before: contentOf(before), after: contentOf(after) };
  return { home: after, past: [...history.past, step].slice(-MOST_STEPS), future: [] };
}

export function undoStep({ home, past, future }: HomeHistory): HomeHistory {
  const step = past.at(-1);
  return step
    ? { home: withContent(home, step.before), past: past.slice(0, -1), future: [...future, step] }
    : { home, past, future };
}

export function redoStep({ home, past, future }: HomeHistory): HomeHistory {
  const step = future.at(-1);
  return step
    ? { home: withContent(home, step.after), past: [...past, step], future: future.slice(0, -1) }
    : { home, past, future };
}

export function describeStep({ words, storey }: Step, { floors, shown }: Home): string {
  const floor = floors.find((one) => one.storey === storey);
  const isInView = shown !== null && floors[shown] === floor;
  return floor && floors.length > 1 && !isInView ? `${words} (${floor.name})` : words;
}

export function picturesIn({ home, past, future }: HomeHistory): string[] {
  const contents = [home, ...[...past, ...future].flatMap(({ before, after }) => [before, after])];
  return contents.flatMap(({ floors }) => floors.map(({ src }) => src));
}

function contentOf({ floors, roof, paint }: Home): HomeContent {
  return { floors, roof, paint };
}

function haveSameContent(first: Home, second: Home): boolean {
  return haveSameFloors(first, second) && first.roof === second.roof && first.paint === second.paint;
}
