import type { HomeShape } from "./messages.ts";
import { hasSameContent } from "./same-content.ts";
import type { TracedHome } from "./traced-home.ts";

type KnownHome = { shape: HomeShape; traced: TracedHome };

const MOST_HOMES = 3;
let known: KnownHome[] = [];

export function recallHome(shape: HomeShape): TracedHome | null {
  return known.find((home) => hasSameContent(home.shape, shape))?.traced ?? null;
}

export function rememberHome(shape: HomeShape, traced: TracedHome): void {
  const others = known.filter((home) => !hasSameContent(home.shape, shape));
  known = [{ shape, traced }, ...others].slice(0, MOST_HOMES);
}
