import { cornersOf } from "../box.ts";
import type { Box } from "../box.ts";
import { distance, spotBetween } from "../geometry.ts";
import type { Spot } from "../geometry.ts";

export const EDGE_STEP = 0.025;

export function edgeAround(box: Box, reach: number): Spot[] {
  const edge: Spot[] = [];
  const bends = bendsAround(box, reach);
  for (const [index, from] of bends.entries()) {
    const to = bends[(index + 1) % bends.length] ?? from;
    const count = Math.ceil(distance(from, to) / EDGE_STEP);
    for (let step = 0; step < count; step++) {
      edge.push(spotBetween(from, to, step / count));
    }
  }
  return edge;
}

function bendsAround(box: Box, reach: number): Spot[] {
  const { along } = box;
  const bends: Spot[] = [];
  const turns = Math.max(1, Math.ceil((reach * Math.PI) / 2 / EDGE_STEP));
  for (const [index, corner] of cornersOf(box).entries()) {
    for (let turn = 0; turn <= turns; turn++) {
      const angle = Math.PI + ((index + turn / turns) * Math.PI) / 2;
      const cos = Math.cos(angle) * reach;
      const sin = Math.sin(angle) * reach;
      bends.push({ x: corner.x + along.x * cos - along.z * sin, z: corner.z + along.z * cos + along.x * sin });
    }
  }
  return bends;
}
