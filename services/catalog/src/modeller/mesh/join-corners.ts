import { itemAt } from "../../item-at.ts";
import type { Mesh } from "./mesh.ts";
import { numberPlaces } from "./open-edges.ts";

type Pair = readonly [number, number];

export function joinCorners(mesh: Mesh, isJoined: (corner: number) => boolean = () => true): number[] {
  const places = numberPlaces(mesh);
  const parents = places.map((_, place) => place);
  const rootOf = (place: number): number => {
    let root = place;
    while (itemAt(parents, root) !== root) {
      parents[root] = itemAt(parents, itemAt(parents, root));
      root = itemAt(parents, root);
    }
    return root;
  };
  for (const [first, second, third] of mesh.triangles) {
    const pairs: readonly Pair[] = [
      [first, second],
      [second, third],
      [third, first],
    ];
    for (const [start, end] of pairs.filter((pair) => pair.every((corner) => isJoined(corner)))) {
      parents[rootOf(itemAt(places, start))] = rootOf(itemAt(places, end));
    }
  }
  return places.map((place) => rootOf(place));
}
