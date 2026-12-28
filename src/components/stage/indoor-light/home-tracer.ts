import type { Vector3 } from "three";

import { itemAt } from "../../../lib/item-at.ts";
import { clamp } from "../../../lib/plan/geometry.ts";
import { dot, FIRST_SKY, SKY_AROUND, SKY_UPWARD, spotIn } from "./chart.ts";
import type { Chart, Surface, Triple } from "./chart.ts";
import { QuickSearch } from "./quick-search.ts";
import type { Hit } from "./quick-search.ts";

export type Shapes = {
  corners: Float32Array<ArrayBuffer>;
  surfaceOf: Uint16Array<ArrayBuffer>;
  surfaces: Surface[];
};
type Sight = { triangle: number; surface: number; place: Vector3; isInside: boolean };

const NUMBERS_IN_TRIANGLE = 9;

export class HomeTracer {
  private readonly shapes: Shapes;
  private readonly quick: QuickSearch;

  constructor(shapes: Shapes) {
    this.quick = new QuickSearch(shapes.corners, trianglesInTheWay(shapes));
    this.shapes = shapes;
  }

  look(from: Triple, toward: Triple): Sight | null {
    let nearest: Sight | null = null;
    for (const hit of this.quick.findNearest(from, toward)) {
      const sight = this.sightOf(hit, toward);
      nearest = nearest ? this.better(nearest, sight) : sight;
    }
    return nearest;
  }

  mayBeInside(from: Triple, toward: Triple): boolean {
    return this.quick.findNearest(from, toward).some((hit) => this.sightOf(hit, toward).isInside);
  }

  isClear(from: Triple, toward: Triple, distance = Infinity): boolean {
    return this.quick.isClear(from, toward, distance);
  }

  private sightOf({ triangle, place }: Hit, toward: Triple): Sight {
    const surface = this.shapes.surfaceOf[triangle] ?? 0;
    const { facing, isSolid } = itemAt(this.shapes.surfaces, surface);
    return { triangle, surface, place, isInside: isSolid && dot(facing, toward) > 0 };
  }

  private better(one: Sight, other: Sight): Sight {
    if (one.isInside !== other.isInside) {
      return one.isInside ? other : one;
    }
    return this.comesFirst(one.triangle, other.triangle) ? one : other;
  }

  private comesFirst(one: number, other: number): boolean {
    const { corners } = this.shapes;
    for (let number = 0; number < NUMBERS_IN_TRIANGLE; number++) {
      const apart =
        (corners[one * NUMBERS_IN_TRIANGLE + number] ?? 0) - (corners[other * NUMBERS_IN_TRIANGLE + number] ?? 0);
      if (apart !== 0) {
        return apart < 0;
      }
    }
    return one < other;
  }
}

export function trianglesInTheWay({ surfaceOf, surfaces }: Shapes): number[] {
  return [...surfaceOf.keys()].filter((triangle) => itemAt(surfaces, surfaceOf[triangle] ?? 0).blocksLight);
}

export function skyPart([x, y, z]: Triple): number {
  const around = Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 0.5) * SKY_AROUND) % SKY_AROUND;
  const upward = Math.min(2 * SKY_UPWARD - 1, Math.floor((y + 1) * SKY_UPWARD));
  return FIRST_SKY + upward * SKY_AROUND + around;
}

export function nearestSpot(chart: Chart, { x, y, z }: Vector3): number {
  const { start, across, up, columns, rows, stepAcross, stepUp } = chart;
  const from: Triple = [x - start[0], y - start[1], z - start[2]];
  const column = clamp(Math.round(dot(from, across) / stepAcross), 0, columns - 1);
  const row = clamp(Math.round(dot(from, up) / stepUp), 0, rows - 1);
  return spotIn(chart, column, row);
}
