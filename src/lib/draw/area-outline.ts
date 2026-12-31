import { itemAt } from "../item-at.ts";
import { edgesOf, polygonArea } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { crossesItself, MOST_CORNERS } from "./outlines.ts";
import { areParallel, lengthOf } from "./spans.ts";

export const FEWEST_CORNERS = 3;
const SMALLEST = 0.01;
const NARROWEST = 0.02;
const SHORTEST_SIDE = 0.01;

export function findAreaFault(corners: Spot[]): string | null {
  if (corners.length < FEWEST_CORNERS) {
    return `An area needs at least ${FEWEST_CORNERS} corners.`;
  }
  if (corners.length > MOST_CORNERS) {
    return `An area has at most ${MOST_CORNERS} corners.`;
  }
  if (edgesOf(corners).some((edge) => lengthOf(edge) < SHORTEST_SIDE)) {
    return "Two corners of the area would lie in one place.";
  }
  if (crossesItself(corners) || foldsBack(corners)) {
    return "The outline of the area would cross itself. Give its corners in order around it.";
  }
  return polygonArea(corners) < SMALLEST || breadthOf(corners) < NARROWEST
    ? "That area would be too small to see."
    : null;
}

export function breadthOf(corners: Spot[]): number {
  return (2 * polygonArea(corners)) / edgesOf(corners).reduce((sum, edge) => sum + lengthOf(edge), 0);
}

function foldsBack(corners: Spot[]): boolean {
  const edges = edgesOf(corners);
  return edges.some((edge, index) => {
    const before = itemAt(edges, index - 1);
    const goesBack =
      (edge.end.x - edge.start.x) * (before.end.x - before.start.x) +
        (edge.end.z - edge.start.z) * (before.end.z - before.start.z) <
      0;
    return goesBack && areParallel(edge, before);
  });
}
