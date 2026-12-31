export type Vector = { x: number; y: number; z: number };
export type Affine = { x: Vector; y: Vector; z: Vector; origin: Vector };

const UP: Vector = { x: 0, y: 1, z: 0 };
const SLANT_TOLERANCE = 1e-6;
const NOWHERE: Vector = { x: 0, y: 0, z: 0 };

export const UNCHANGED: Affine = {
  x: { x: 1, y: 0, z: 0 },
  y: UP,
  z: { x: 0, y: 0, z: 1 },
  origin: NOWHERE,
};

export function movePoint({ x, y, z, origin }: Affine, point: Vector): Vector {
  return {
    x: x.x * point.x + y.x * point.y + z.x * point.z + origin.x,
    y: x.y * point.x + y.y * point.y + z.y * point.z + origin.y,
    z: x.z * point.x + y.z * point.y + z.z * point.z + origin.z,
  };
}

export function combine(outer: Affine, inner: Affine): Affine {
  const directions = { ...outer, origin: NOWHERE };
  return {
    x: movePoint(directions, inner.x),
    y: movePoint(directions, inner.y),
    z: movePoint(directions, inner.z),
    origin: movePoint(outer, inner.origin),
  };
}

export function isSlanted({ x, y, z }: Affine): boolean {
  return ![
    [x, y],
    [y, z],
    [z, x],
  ].every(([one = NOWHERE, other = NOWHERE]) => Math.abs(cosineBetween(one, other)) <= SLANT_TOLERANCE);
}

export function isMirrored({ x, y, z }: Affine): boolean {
  const { x: across, y: up, z: deep } = cross(x, y);
  return across * z.x + up * z.y + deep * z.z < 0;
}

export function normalMover(affine: Affine): (normal: Vector) => Vector {
  const { x, y, z } = affine;
  const cofactors = { x: cross(y, z), y: cross(z, x), z: cross(x, y), origin: NOWHERE };
  const side = isMirrored(affine) ? -1 : 1;
  return (normal) => toUnit(movePoint(cofactors, normal), side);
}

function cosineBetween(one: Vector, other: Vector): number {
  const along = one.x * other.x + one.y * other.y + one.z * other.z;
  return along / (Math.hypot(one.x, one.y, one.z) * Math.hypot(other.x, other.y, other.z));
}

function toUnit({ x, y, z }: Vector, side: number): Vector {
  const length = Math.hypot(x, y, z) * side;
  return length !== 0 && Number.isFinite(length) ? { x: x / length, y: y / length, z: z / length } : UP;
}

function cross(one: Vector, other: Vector): Vector {
  return {
    x: one.y * other.z - one.z * other.y,
    y: one.z * other.x - one.x * other.z,
    z: one.x * other.y - one.y * other.x,
  };
}
