import type { Spot } from "../../../lib/plan/geometry.ts";
import { forward } from "../../../lib/plan/walk.ts";
import type { Barrier } from "../../../lib/plan/walk.ts";
import type { SeenPose } from "../../stage/pose-store.ts";

const RAYS = 96;
const FARTHEST = 30;

export function seenArea(pose: SeenPose, fieldOfView: number, walls: Barrier[]): Spot[] {
  const rays = Array.from({ length: RAYS + 1 }, (_, index) => {
    const way = forward(pose.heading + (0.5 - index / RAYS) * fieldOfView);
    const reach = Math.min(FARTHEST, ...walls.map((wall) => reachToWall(pose, way, wall)));
    return { x: pose.x + way.x * reach, z: pose.z + way.z * reach };
  });
  return [pose, ...rays];
}

function reachToWall(from: Spot, way: Spot, { start, end }: Barrier): number {
  const along = { x: end.x - start.x, z: end.z - start.z };
  const cross = way.x * along.z - way.z * along.x;
  if (Math.abs(cross) < 1e-9) {
    return Infinity;
  }
  const gap = { x: start.x - from.x, z: start.z - from.z };
  const reach = (gap.x * along.z - gap.z * along.x) / cross;
  const share = (gap.x * way.z - gap.z * way.x) / cross;
  return reach > 0 && share >= 0 && share <= 1 ? reach : Infinity;
}
