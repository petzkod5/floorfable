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
    const { treads, way, to } = climb;
    const steps = treads.map(({ box }) => cornersOf(box));
    return (
      <g
        key={steps
          .flat()
          .map(({ x, z }) => `${x},${z}`)
          .join(" ")}
        className="plan-stairs"
        data-climb={to ? index : undefined}
      >
        {to && <title>{`Go ${way} to ${to.name}`}</title>}
        <path className="plan-stairs-reach" d={pathAround(steps)} />
        <path d={pathAround(steps)} />
        {treads.length > 2 && <Arrow spots={treads.slice(0, -1).map(({ box }) => box.at)} />}
      </g>
    );
  });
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
