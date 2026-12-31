import type { ReactNode } from "react";

import type { ShownShower } from "../../../lib/plan/furniture/catalog.ts";

const RIM = 0.08;
const ROUND = 0.14;
const DRAIN = { radius: 0.03, fromEnd: 0.24 };
const GLASS_IN = 0.03;
const BETWEEN_DOORS = 0.03;
const OVERLAP = 0.05;

export function TubMark({ tub }: { tub: ShownShower }): ReactNode {
  const { width, depth, fixedSide } = tub;
  const toward = fixedSide === "left" ? 1 : -1;
  return (
    <>
      <rect x={RIM - width / 2} y={RIM - depth / 2} width={width - RIM * 2} height={depth - RIM * 2} rx={ROUND} />
      <circle cx={toward * (DRAIN.fromEnd - width / 2)} r={DRAIN.radius} />
      <TubGlass tub={tub} toward={toward} />
    </>
  );
}

function TubGlass({ tub: { width, depth, entrance }, toward }: { tub: ShownShower; toward: number }): ReactNode {
  const end = (-toward * width) / 2;
  const front = depth / 2 - GLASS_IN;
  if (entrance === "tub") {
    return null;
  }
  return entrance === "tub-screen" ? (
    <line x1={end} x2={0} y1={front} y2={front} />
  ) : (
    <>
      <line x1={end} x2={toward * OVERLAP} y1={front - BETWEEN_DOORS} y2={front - BETWEEN_DOORS} />
      <line x1={-toward * OVERLAP} x2={-end} y1={front} y2={front} />
    </>
  );
}
