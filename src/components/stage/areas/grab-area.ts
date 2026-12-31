import { shiftBy } from "../../../lib/draw/free-place.ts";
import { moveAreaPart } from "../../../lib/draw/reshape-area.ts";
import type { AreaPart } from "../../../lib/draw/reshape-area.ts";
import { snapWallEnd, snapWallShift } from "../../../lib/draw/snap-walls.ts";
import { snapShift, snappingTo } from "../../../lib/draw/snap.ts";
import { gapToLine, lengthOf } from "../../../lib/draw/spans.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { distance, edgesOf, isInside } from "../../../lib/plan/geometry.ts";
import type { Spot } from "../../../lib/plan/geometry.ts";
import { snappingFor } from "../draw/draft-wall.ts";
import { STEP } from "../draw/steps.ts";
import { withAreas } from "./areas.ts";
import type { AreaDraft, AreaOnPlan, Areas } from "./areas.ts";

export type AreaGrab = { area: AreaOnPlan; part: AreaPart | null };
type Pull = { by: Spot } & Omit<Parameters<typeof snappingFor>[1], "grab">;

const PARTS_TO_GRAB = 3;

export function grabArea({ all, chosen }: Pick<Areas, "all" | "chosen">, spot: Spot, reach: number): AreaGrab | null {
  const part = chosen && partAt(chosen.corners, spot, reach);
  if (part) {
    return { area: chosen, part };
  }
  const area = all.findLast(({ corners }) => isInside(spot, corners));
  return area ? { area, part: null } : null;
}

export function pullArea(areas: Areas, { area, part }: AreaGrab, pull: Pull): AreaDraft {
  const { corners, id } = area;
  const sketch = withAreas(areas, id);
  if (!part) {
    const { by, isFree, units } = pull;
    return { kind: "move", area: id, by: isFree ? by : snapShift(corners, by, snappingTo(sketch, STEP[units])) };
  }
  const by = part.kind === "side" ? sidewaysBy(corners, part.index, pull) : cornerBy(corners, part.index, pull);
  return { kind: "reshape", area: id, corners: moveAreaPart(corners, part, by) };

  function sidewaysBy(outline: Spot[], side: number, { by: wanted, ...wish }: Pull): Spot {
    return snapWallShift(itemAt(edgesOf(outline), side), wanted, snappingFor(sketch, wish));
  }

  function cornerBy(outline: Spot[], index: number, { by: wanted, ...wish }: Pull): Spot {
    const corner = itemAt(outline, index);
    const snapping = snappingFor(sketch, wish);
    const others = wish.isFree ? [] : outline.toSpliced(index, 1);
    const [to] = shiftBy([corner], wanted);
    const { x, z } = snapWallEnd(to ?? corner, null, { ...snapping, ends: [...snapping.ends, ...others] });
    return { x: x - corner.x, z: z - corner.z };
  }
}

function partAt(corners: Spot[], spot: Spot, reach: number): AreaPart | null {
  const sides = edgesOf(corners);
  const [nearest] = corners
    .map((corner, index) => ({ index, far: distance(corner, spot) }))
    .toSorted((first, second) => first.far - second.far);
  if (nearest) {
    const { index, far } = nearest;
    const shortest = Math.min(lengthOf(itemAt(sides, index)), lengthOf(itemAt(sides, index - 1)));
    if (far < Math.min(reach, shortest / PARTS_TO_GRAB)) {
      return { kind: "corner", index };
    }
  }
  const [side] = sides
    .map((line, index) => ({ index, far: gapToLine(line, spot) }))
    .filter(({ far }) => far < reach)
    .toSorted((first, second) => first.far - second.far);
  return side ? { kind: "side", index: side.index } : null;
}
