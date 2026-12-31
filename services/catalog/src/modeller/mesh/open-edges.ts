import { itemAt } from "../../item-at.ts";
import { boundsOf } from "./mesh.ts";
import type { Mesh } from "./mesh.ts";
import { lengthOf } from "./vector.ts";

const STEPS_ACROSS = 100_000;

export function shareOfOpenEdges(mesh: Mesh): number {
  const places = numberPlaces(mesh);
  const uses = new Map<number, number>();
  for (const [first, second, third] of mesh.triangles) {
    const corners = [itemAt(places, first), itemAt(places, second), itemAt(places, third)] as const;
    for (const [start, end] of [
      [corners[0], corners[1]],
      [corners[1], corners[2]],
      [corners[2], corners[0]],
    ] as const) {
      const edge = Math.min(start, end) * places.length + Math.max(start, end);
      uses.set(edge, (uses.get(edge) ?? 0) + 1);
    }
  }
  return [...uses.values()].filter((times) => times === 1).length / uses.size;
}

export function numberPlaces(mesh: Mesh): number[] {
  const step = lengthOf(boundsOf(mesh).size) / STEPS_ACROSS;
  const numbers = new Map<string, number>();
  return mesh.vertices.map(({ point: { x, y, z } }) => {
    const place = [x, y, z].map((value) => Math.round(value / step)).join(" ");
    const number = numbers.get(place) ?? numbers.size;
    numbers.set(place, number);
    return number;
  });
}
