import { areasIn, isArea, isSameArea, isSameFinish, MOST_AREAS } from "./flooring.ts";
import type { FloorArea, LaidFloor } from "./flooring.ts";

type Versions = Record<"base" | "ours" | "theirs", LaidFloor[]>;

export function putArea(flooring: LaidFloor[], area: FloorArea): LaidFloor[] {
  return flooring.some((laid) => hasId(laid, area))
    ? flooring.map((laid) => (hasId(laid, area) ? area : laid))
    : [...flooring, area];
}

export function mergeAreas({ base, ours, theirs }: Versions): FloorArea[] {
  const [before, mine, next] = [byId(base), byId(ours), byId(theirs)];
  const kept = [...mine.values()].flatMap((area) => {
    const known = before.get(area.id);
    const latest = next.get(area.id);
    if (!latest) {
      return known ? [] : [area];
    }
    return [isSameArea(latest, known) ? area : latest];
  });
  const added = [...next.values()].filter(({ id }) => !mine.has(id) && !before.has(id));
  return [...kept, ...added].slice(0, MOST_AREAS);
}

export function haveSameShapes(first: LaidFloor[], second: LaidFloor[]): boolean {
  if (first === second || (areasIn(first).length === 0 && areasIn(second).length === 0)) {
    return true;
  }
  return JSON.stringify(shapesOf(first)) === JSON.stringify(shapesOf(second));
}

function shapesOf(flooring: LaidFloor[]): object[] {
  return flooring.map((laid) => {
    const like = flooring.findIndex((other) => isSameFinish(other, laid));
    const { storey } = laid;
    return isArea(laid)
      ? { corners: laid.corners.map(({ x, z: down }) => [x, down]), storey, like }
      : { x: laid.x, z: laid.z, storey, like };
  });
}

function hasId(laid: LaidFloor, { id }: FloorArea): boolean {
  return isArea(laid) && laid.id === id;
}

function byId(flooring: LaidFloor[]): Map<string, FloorArea> {
  return new Map(areasIn(flooring).map((area) => [area.id, area]));
}
