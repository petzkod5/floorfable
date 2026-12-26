import type { BufferGeometry } from "three";

import type { Flat } from "./drawn-shapes.ts";
import { creasedLoft } from "./loft.ts";
import type { Triple } from "./part-shapes.ts";

export type Stop = { x: number; z: number; facing: number };
export type Section = [inward: number, y: number][];

const ARC_STEP = 0.16;

export function wall(path: Stop[], sectionAt: (share: number) => Section): BufferGeometry {
  return creasedLoft(
    path.map((stop, index) =>
      sectionAt(index / (path.length - 1))
        .toReversed()
        .map(([inward, y]): Triple => {
          const [x, z] = inside(stop, inward);
          return [x, y, z];
        }),
    ),
  );
}

export function arc([x, z]: Flat, radius: number, [from, to]: Flat): Stop[] {
  const steps = Math.max(1, Math.ceil(Math.abs(to - from) / ARC_STEP));
  return Array.from({ length: steps + 1 }, (_, step) => {
    const facing = from + ((to - from) * step) / steps;
    return { x: x + Math.cos(facing) * radius, z: z + Math.sin(facing) * radius, facing };
  });
}

export function inside({ x, z, facing }: Stop, inset: number): Flat {
  return [x - Math.cos(facing) * inset, z - Math.sin(facing) * inset];
}
