import type { ReactNode } from "react";

import type { Level } from "../../../lib/house/level.ts";
import { moved } from "../../../lib/house/move-plan.ts";
import { isInside } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import type { Opening, Wall } from "../../../lib/plan/model.ts";
import { spotOnFace } from "../../../lib/plan/paint/stretches.ts";
import type { Side } from "../../../lib/plan/paint/stretches.ts";
import { isUnderRoof } from "../../../lib/plan/roof.ts";
import { pointOnWall } from "../../../lib/plan/walls.ts";

type OpeningMarkProps = { wall: Wall; opening: Opening; level: Level };
type Leaf = { hinge: number; tip: number };

const WIDEST_LEAF = 1.3;
const WIDEST_PAIR = 2.6;
const LOOK_DISTANCE = 0.3;

export function OpeningMark({ wall, opening, level }: OpeningMarkProps): ReactNode {
  const { kind, from, to } = opening;
  if (kind === "passage") {
    return null;
  }
  const { x, z } = wall.start;
  const turn = (Math.atan2(wall.end.z - z, wall.end.x - x) * 180) / Math.PI;
  if (kind === "door" && to - from <= WIDEST_PAIR) {
    return <Swing leaves={leavesOf(opening)} wall={wall} side={swingSide(wall, opening, level)} />;
  }
  return (
    <g className="plan-glass" transform={`translate(${x} ${z}) rotate(${turn})`}>
      {kind === "window" && <rect x={from} y={-wall.thickness / 2} width={to - from} height={wall.thickness} />}
      <line x1={from} x2={to} />
    </g>
  );
}

function Swing({ leaves, wall, side }: { leaves: Leaf[]; wall: Wall; side: Side }): ReactNode {
  return leaves.map(({ hinge, tip }) => {
    const reach = Math.abs(tip - hinge);
    const start = spotOnFace({ wall, side }, hinge, reach - wall.thickness / 2);
    const pivot = pointOnWall(wall, hinge);
    const end = pointOnWall(wall, tip);
    const sweep = tip > hinge === side > 0 ? 0 : 1;
    return (
      <path
        key={hinge}
        className="plan-swing"
        d={`M${pivot.x} ${pivot.z}L${start.x} ${start.z}A${reach} ${reach} 0 0 ${sweep} ${end.x} ${end.z}`}
      />
    );
  });
}

function leavesOf({ from, to }: Opening): Leaf[] {
  const middle = (from + to) / 2;
  return to - from > WIDEST_LEAF
    ? [
        { hinge: from, tip: middle },
        { hinge: to, tip: middle },
      ]
    : [{ hinge: from, tip: to }];
}

function swingSide(wall: Wall, { from, to }: Opening, level: Level): Side {
  const drawbackOf = (side: Side): number =>
    drawbackAt(moved(spotOnFace({ wall, side }, (from + to) / 2, LOOK_DISTANCE), level.shift), level);
  return drawbackOf(1) <= drawbackOf(-1) ? 1 : -1;
}

function drawbackAt(spot: Spot, { cover, placed }: Level): number {
  if (!isUnderRoof(spot, cover)) {
    return 2;
  }
  return placed.rooms.find(({ corners }) => isInside(spot, corners))?.kind === "hallway" ? 1 : 0;
}
