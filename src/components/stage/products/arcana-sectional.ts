import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { ARCANA_ROW, arcanaLayoutFor } from "./arcana-layouts.ts";
import type { ArcanaEnd, ArcanaLayout } from "./arcana-layouts.ts";
import { slab } from "./drawn-shapes.ts";
import type { Flat } from "./drawn-shapes.ts";
import type { ProductModel } from "./product-model.ts";
import { arc, inside, wall } from "./wall.ts";
import type { Section, Stop } from "./wall.ts";

type Run = { from: Flat; to: Flat; heading: number };
type Side = 1 | -1;

const END_CORNER = 14;
const BUMPER = 20;
const QUARTER = Math.PI / 2;
const BACK_SECTION: Section = [
  [0, 1],
  [0, 28],
  [0.6, 29.8],
  [2, 31],
  [5, 31],
  [7.4, 30],
  [9.4, 27.8],
  [11, 24.5],
  [12.1, 20.5],
  [12.5, 16],
  [12.5, 1],
];

export function arcanaSectional(product: ShownProduct): ProductModel {
  const layout = arcanaLayoutFor(product);
  const runs = runsOf(layout);
  const body = backPath(runs, layout, 0);
  const front = frontOf(runs, layout);
  const outline = (inset: number): Flat[] => [...body.map((stop) => inside(stop, inset)), ...front];
  return {
    recolored: "cloth",
    layers: () => [
      {
        color: "#d3b48a",
        finish: "cloth",
        parts: [
          slab(outline(1), { from: 1, to: 17.5, round: 1.6 }),
          wall(backPath(runs, layout, BUMPER), () => BACK_SECTION),
        ],
      },
      { color: "#2a2725", finish: "painted", parts: [slab(outline(2), { from: 0, to: 1.2, round: 0.5 })] },
    ],
  };
}

function runsOf({ heading, runs, turns }: ArcanaLayout): Run[] {
  const placed: Run[] = [];
  let from: Flat = [0, 0];
  let degrees = heading;
  for (const [index, length] of runs.entries()) {
    const angle = (degrees * Math.PI) / 180;
    const to: Flat = [from[0] + Math.cos(angle) * length, from[1] + Math.sin(angle) * length];
    placed.push({ from, to, heading: angle });
    from = to;
    degrees += turns[index] ?? 0;
  }
  return placed;
}

function frontOf(runs: Run[], { start, finish }: ArcanaLayout): Flat[] {
  const corners = [...runs.map(({ from }) => from), ...runs.slice(-1).map(({ to }) => to)];
  return corners.slice(start === "arm" ? 1 : 0, finish === "arm" ? -1 : undefined).toReversed();
}

function backPath(runs: Run[], { start, finish }: ArcanaLayout, bumper: number): Stop[] {
  const [first, last] = [runs.at(0), runs.at(-1)];
  const bends = runs.slice(1).flatMap(({ from, heading }, index) => {
    const before = runs[index]?.heading ?? heading;
    return arc(from, ARCANA_ROW, [before - QUARTER, heading - QUARTER]);
  });
  return [
    ...(first ? endPath(first.from, first.heading, 1, { end: start, bumper }) : []),
    ...bends,
    ...(last ? endPath(last.to, last.heading, -1, { end: finish, bumper }) : []),
  ];
}

function endPath(tip: Flat, heading: number, side: Side, { end, bumper }: { end: ArcanaEnd; bumper: number }): Stop[] {
  const back = heading - QUARTER;
  const spot = (along: number, behind: number): Flat => [
    tip[0] + Math.cos(heading) * side * along + Math.cos(back) * behind,
    tip[1] + Math.sin(heading) * side * along + Math.sin(back) * behind,
  ];
  if (end !== "arm") {
    const [x, z] = spot(end === "bumper" ? bumper : 0, ARCANA_ROW);
    return [{ x, z, facing: back }];
  }
  const outside = back - side * QUARTER;
  const corner = arc(spot(END_CORNER, ARCANA_ROW - END_CORNER), END_CORNER, [outside, back]);
  const stops = [{ x: tip[0], z: tip[1], facing: outside }, ...corner];
  return side === 1 ? stops : stops.toReversed();
}
