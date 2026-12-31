import type { BufferGeometry } from "three";

import { dot } from "./chart.ts";
import type { Triple } from "./chart.ts";
import { cornersOf } from "./patches.ts";

export type SideInLayers = { side: Triple; facing: Triple; layers: number[][] };

const DOWNWARD = -0.5;

export function foldLips(shape: BufferGeometry, sides: SideInLayers[]): SideInLayers[] {
  const fronts = sides.filter(({ side }) => side[2] !== 0);
  const [front] = fronts;
  if (!front || fronts.length < 2) {
    return sides;
  }
  const lips = sides
    .filter(({ side }) => side[2] === 0 && side[1] > DOWNWARD)
    .flatMap(({ layers }) => layers.at(-1) ?? []);
  const depths = new Map(sides.flatMap(({ layers }) => layers.flat()).map((one) => [one, depthOf(shape, front, one)]));
  const middle = (Math.max(...depths.values()) + Math.min(...depths.values())) / 2;
  const folded = new Set(lips);
  return sides.map((one) => {
    if (!fronts.includes(one)) {
      const layers = one.layers.map((layer) => layer.filter((triangle) => !folded.has(triangle)));
      return { ...one, layers: layers.filter(({ length }) => length > 0) };
    }
    const own = lips.filter((lip) => (depths.get(lip) ?? 0) > middle === (one === front));
    return {
      ...one,
      layers: one.layers.map((layer, index, { length }) => (index === length - 1 ? [...layer, ...own] : layer)),
    };
  });
}

function depthOf(shape: BufferGeometry, { facing }: SideInLayers, triangle: number): number {
  const position = shape.getAttribute("position");
  const depths = cornersOf(shape, triangle).map((corner) =>
    dot([position.getX(corner), position.getY(corner), position.getZ(corner)], facing),
  );
  return depths.reduce((sum, depth) => sum + depth, 0) / depths.length;
}
