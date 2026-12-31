export type Vector = { x: number; y: number; z: number };

const RADIANS_PER_DEGREE = Math.PI / 180;

export function radians(angle: number): number {
  return angle * RADIANS_PER_DEGREE;
}

export function degrees(angle: number): number {
  return angle / RADIANS_PER_DEGREE;
}

export function subtract(from: Vector, by: Vector): Vector {
  return { x: from.x - by.x, y: from.y - by.y, z: from.z - by.z };
}

export function multiply(one: Vector, other: Vector): Vector {
  return { x: one.x * other.x, y: one.y * other.y, z: one.z * other.z };
}

export function divide(one: Vector, other: Vector): Vector {
  return { x: one.x / other.x, y: one.y / other.y, z: one.z / other.z };
}

export function scale({ x, y, z }: Vector, factor: number): Vector {
  return { x: x * factor, y: y * factor, z: z * factor };
}

export function cross(one: Vector, other: Vector): Vector {
  return {
    x: one.y * other.z - one.z * other.y,
    y: one.z * other.x - one.x * other.z,
    z: one.x * other.y - one.y * other.x,
  };
}

export function lengthOf({ x, y, z }: Vector): number {
  return Math.hypot(x, y, z);
}

export function toUnit(vector: Vector): Vector {
  const length = lengthOf(vector);
  return length > 0 ? scale(vector, 1 / length) : { x: 0, y: 1, z: 0 };
}

export function leanBy(angle: number): (vector: Vector) => Vector {
  const [cos, sin] = [Math.cos(radians(angle)), Math.sin(radians(angle))];
  return ({ x, y, z }) => ({ x, y: y * cos - z * sin, z: y * sin + z * cos });
}

export function turnBy(angle: number): (vector: Vector) => Vector {
  const [cos, sin] = [Math.cos(radians(angle)), Math.sin(radians(angle))];
  return ({ x, y, z }) => ({ x: x * cos + z * sin, y, z: z * cos - x * sin });
}
