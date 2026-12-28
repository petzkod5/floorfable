import type { House } from "../../../lib/house/house.ts";
import type { HomeShape, KnownHome } from "./messages.ts";
import { hasSameContent } from "./same-content.ts";
import type { TracedHome } from "./traced-home.ts";

export type Roofs = House["roofs"];
type LitHome = KnownHome & { roofs: Roofs };

const MOST_HOMES = 3;
const ENOUGH_ALIKE = 2 / 3;
let known: LitHome[] = [];

export function recallHome(shape: HomeShape): TracedHome | null {
  return known.find((home) => hasSameContent(home.shape, shape))?.traced ?? null;
}

export function recallOtherFurniture(shape: HomeShape, roofs: Roofs): KnownHome | null {
  const home = known.find((one) => one.roofs === roofs && isAlike(one.shape, shape));
  return home ? { shape: home.shape, traced: home.traced } : null;
}

function isAlike({ surfaceOf: one }: HomeShape, { surfaceOf: other }: HomeShape): boolean {
  return Math.min(one.length, other.length) > Math.max(one.length, other.length) * ENOUGH_ALIKE;
}

export function rememberHome(home: LitHome): void {
  const others = known.filter(({ shape }) => !hasSameContent(shape, home.shape));
  known = [home, ...others].slice(0, MOST_HOMES);
}
