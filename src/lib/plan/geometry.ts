export type Spot = { x: number; z: number };
export type Segment = { start: Spot; end: Spot };
export type Bounds = { left: number; right: number; top: number; bottom: number };

const ROUNDING = 1e-9;

export function distance(from: Spot, to: Spot): number {
  return Math.hypot(from.x - to.x, from.z - to.z);
}

export function isShorterThan(reach: number, x: number, z: number): boolean {
  const square = x * x + z * z;
  const limit = reach * reach;
  const isTooCloseToCall = Math.abs(square - limit) <= limit * ROUNDING;
  return isTooCloseToCall ? Math.hypot(x, z) < reach : square < limit;
}

export function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}

export function middleOf({ start, end }: Segment): Spot {
  return { x: (start.x + end.x) / 2, z: (start.z + end.z) / 2 };
}

export function spotBetween(from: Spot, to: Spot, share: number): Spot {
  return { x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share };
}

export function inFrame({ x, z }: Spot, at: Spot, along: Spot): Spot {
  return {
    x: (x - at.x) * along.x + (z - at.z) * along.z,
    z: (z - at.z) * along.x - (x - at.x) * along.z,
  };
}

export function boundsOf(spots: Spot[]): Bounds {
  const across = spots.map(({ x }) => x);
  const down = spots.map(({ z }) => z);
  return {
    left: Math.min(...across),
    right: Math.max(...across),
    top: Math.min(...down),
    bottom: Math.max(...down),
  };
}

export function isInside({ x, z }: Spot, corners: Spot[]): boolean {
  let isIn = false;
  let start = corners.at(-1);
  for (const end of corners) {
    if (start && end.z > z !== start.z > z && x < crossingAt(z, start, end)) {
      isIn = !isIn;
    }
    start = end;
  }
  return isIn;
}

export function crossingsAt(z: number, corners: Spot[]): number[] {
  const crossings: number[] = [];
  let start = corners.at(-1);
  for (const end of corners) {
    if (start && end.z > z !== start.z > z) {
      crossings.push(crossingAt(z, start, end));
    }
    start = end;
  }
  return crossings;
}

export function isBetweenCrossings(x: number, crossings: number[]): boolean {
  let isIn = false;
  for (const crossing of crossings) {
    if (x < crossing) {
      isIn = !isIn;
    }
  }
  return isIn;
}

function crossingAt(z: number, start: Spot, end: Spot): number {
  return ((start.x - end.x) * (z - end.z)) / (start.z - end.z) + end.x;
}

export function polygonArea(corners: Spot[]): number {
  return Math.abs(edgesOf(corners).reduce((sum, edge) => sum + crossProduct(edge), 0)) / 2;
}

export function centroidOf(corners: Spot[]): Spot {
  let area = 0;
  let x = 0;
  let z = 0;
  for (const edge of edgesOf(corners)) {
    const cross = crossProduct(edge);
    area += cross;
    x += (edge.start.x + edge.end.x) * cross;
    z += (edge.start.z + edge.end.z) * cross;
  }
  return { x: x / (3 * area), z: z / (3 * area) };
}

export function edgesOf(corners: Spot[]): Segment[] {
  return corners.map((start, index) => ({ start, end: corners[(index + 1) % corners.length] ?? start }));
}

function crossProduct({ start, end }: Segment): number {
  return start.x * end.z - end.x * start.z;
}
