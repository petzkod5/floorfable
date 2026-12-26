import { CASING_STANDS_OUT, INTO_OPENING } from "../plan/casings.ts";
import type { FrameBar, Span } from "../plan/casings.ts";
import type { Wall } from "../plan/model.ts";
import type { Side } from "../plan/paint/stretches.ts";
import { DOOR_TOP, WALL_HEIGHT } from "../plan/walls.ts";

type GarageDoorway = { wall: Wall; clear: Span; inward: Side };
type RolledUp = { space: FrameBar; painted: FrameBar[] };

const RADIUS = 0.15;
const SIDES = 12;
const ROLL_HEIGHT = WALL_HEIGHT - RADIUS - 0.02;
const OFF_THE_CASING = 0.004;
const SLATS = 0.03;
const PANELS = [
  { bottom: 1.95, top: DOOR_TOP - INTO_OPENING - 0.004, behindTheFace: 0.045 },
  { bottom: 1.86, top: 1.945, behindTheFace: 0.03 },
];
const PAST_THE_OPENING = 0.02;
const HAIR = 0.002;

export const LOWEST_OF_GARAGE_DOOR = 1.86;

export function rollUp({ wall, clear, inward }: GarageDoorway): RolledUp {
  const span = { from: clear.from - PAST_THE_OPENING, to: clear.to + PAST_THE_OPENING };
  const face = wall.thickness / 2 + CASING_STANDS_OUT + OFF_THE_CASING;
  const space = {
    ...span,
    bottom: LOWEST_OF_GARAGE_DOOR,
    top: WALL_HEIGHT,
    depth: RADIUS * 2,
    aside: inward * (face + RADIUS),
  };
  const slats = face + SLATS;
  const painted = [
    ...rollAt(span, inward * (face + RADIUS)),
    { ...span, bottom: DOOR_TOP, top: ROLL_HEIGHT, depth: SLATS, aside: inward * (face + SLATS / 2) },
    ...PANELS.map(({ bottom, top, behindTheFace }) => {
      const outer = wall.thickness / 2 - behindTheFace;
      const own = { from: clear.from + HAIR, to: clear.to - HAIR, bottom, top };
      return { ...own, depth: slats + outer, aside: (inward * (slats - outer)) / 2 };
    }),
  ];
  return { space, painted };
}

function rollAt({ from, to }: Span, aside: number): FrameBar[] {
  const thick = RADIUS * 2 * Math.cos(Math.PI / SIDES);
  const side = RADIUS * 2 * Math.sin(Math.PI / SIDES);
  return Array.from({ length: SIDES / 2 }, (_, index) => ({
    from: from + index * HAIR,
    to: to - index * HAIR,
    bottom: ROLL_HEIGHT - side / 2,
    top: ROLL_HEIGHT + side / 2,
    depth: thick,
    aside,
    tilt: (index * Math.PI * 2) / SIDES,
  }));
}
