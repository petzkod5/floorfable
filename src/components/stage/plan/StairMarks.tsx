import type { ReactNode } from "react";

import type { Climb } from "../../../lib/house/climbs.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { cornersOf } from "../../../lib/plan/box.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { headingOf } from "../../../lib/plan/path.ts";
import { pathAround, pointsOf } from "./shapes.ts";

const ARROW = 0.22;
const SPREAD = 0.55;

export function StairMarks({ climbs }: { climbs: Climb[] }): ReactNode {
  return climbs.map((climb, index) => {
    const steps = climb.treads.map(({ box }) => cornersOf(box));
    const key = steps
      .flat()
      .map(({ x, z }) => `${x},${z}`)
      .join(" ");
    if (!climb.to) {
      return (
        <g key={key} className="plan-stairs">
          <Treads climb={climb} />
        </g>
      );
    }
    const label = `Go ${climb.way} to ${climb.to.name}`;
    return (
      <g key={key} className="plan-stairs" data-climb={index} role="button" tabIndex={0} aria-label={label}>
        <title>{label}</title>
        <Treads climb={climb} />
      </g>
    );
  });
}

function Treads({ climb: { treads } }: { climb: Climb }): ReactNode {
  const outlines = pathAround(treads.map(({ box }) => cornersOf(box)));
  return (
    <>
      <path className="plan-stairs-reach" d={outlines} />
      <path d={outlines} />
      {treads.length > 2 && <Arrow spots={treads.slice(0, -1).map(({ box }) => box.at)} />}
    </>
  );
}

function Arrow({ spots }: { spots: Spot[] }): ReactNode {
  const tip = itemAt(spots, -1);
  const before = itemAt(spots, -2);
  const heading = headingOf({ x: tip.x - before.x, z: tip.z - before.z });
  const barb = (turn: number): Spot => ({
    x: tip.x + Math.sin(heading + turn) * ARROW,
    z: tip.z + Math.cos(heading + turn) * ARROW,
  });
  return (
    <>
      <polyline points={pointsOf(spots)} />
      <polyline points={pointsOf([barb(SPREAD), tip, barb(-SPREAD)])} />
    </>
  );
}
