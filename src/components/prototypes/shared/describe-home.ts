import { boundsOf } from "../../../lib/plan/geometry.ts";
import type { Plan, Room } from "../../../lib/plan/model.ts";
import { formatArea, formatLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";

export function describeHome({ rooms, width, depth }: Plan, units: Units): string {
  const area = rooms.filter(({ kind }) => kind !== "outdoor").reduce((sum, room) => sum + room.area, 0);
  return `${formatArea(area, units)}, ${formatLength(width, units)} × ${formatLength(depth, units)}`;
}

export function describeSize({ corners }: Room, units: Units): string {
  const { left, right, top, bottom } = boundsOf(corners);
  return `${formatLength(right - left, units)} × ${formatLength(bottom - top, units)}`;
}
