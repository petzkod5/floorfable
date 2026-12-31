import { itemAt } from "../../item-at.ts";
import { joinCorners } from "../mesh/join-corners.ts";
import { boundsOf } from "../mesh/mesh.ts";
import type { Mesh } from "../mesh/mesh.ts";
import type { Vector } from "../mesh/vector.ts";
import { seeFromAbove } from "../photo/see-from-above.ts";
import { rangeOf } from "../tally.ts";
import { longestOf, unevennessOf } from "./find-tabletop.ts";
import type { Tabletop } from "./find-tabletop.ts";

type Range = ReturnType<typeof rangeOf>;
type Foot = { x: Range; z: Range };
type Spots = readonly Pick<Vector, "x" | "z">[];
export type Part = {
  corners: ReadonlySet<number>;
  foot: Foot;
  stands: "clear-of-the-edge" | "at-the-edge" | "all-along";
};

const EDGE = 0.01;
const DIRECTIONS = 16;
const ALL_ALONG = 0.8;

export function findPartsAbove(mesh: Mesh, { height, surface }: Tabletop): Part[] {
  const cut = height + unevennessOf(mesh);
  const isAbove = (corner: number): boolean => itemAt(mesh.vertices, corner).point.y > cut;
  const names = joinCorners(mesh, isAbove);
  const above = mesh.vertices.flatMap((_, corner) => (isAbove(corner) ? [corner] : []));
  const parts = Map.groupBy(above, (corner) => itemAt(names, corner));
  const feet = findFeet(mesh, isAbove, names);
  const { spots } = seeFromAbove(surface);
  const { size } = boundsOf(surface);
  const margin = longestOf(mesh) * EDGE;
  return [...parts].map(([name, corners]) => {
    const footing = feet.get(name) ?? [];
    const foot = footprintOf(mesh, footing.length > 0 ? footing : corners);
    const isClear = footing.length === 0 || isInside(foot, spots, margin);
    return { corners: new Set(corners), foot, stands: isClear ? "clear-of-the-edge" : placeAtEdge(foot, size) };
  });
}

function findFeet(mesh: Mesh, isAbove: (corner: number) => boolean, names: readonly number[]): Map<number, number[]> {
  const feet = new Map<number, number[]>();
  for (const triangle of mesh.triangles) {
    const top = triangle.find((corner) => isAbove(corner));
    if (top !== undefined) {
      const name = itemAt(names, top);
      const low = triangle.filter((corner) => !isAbove(corner));
      const foot = feet.get(name) ?? [];
      foot.push(...low);
      feet.set(name, foot);
    }
  }
  return feet;
}

function footprintOf({ vertices }: Mesh, corners: readonly number[]): Foot {
  const points = corners.map((corner) => itemAt(vertices, corner).point);
  return { x: rangeOf(points.map(({ x }) => x)), z: rangeOf(points.map(({ z }) => z)) };
}

function isInside({ x, z }: Foot, spots: Spots, margin: number): boolean {
  const middle = { x: (x.from + x.to) / 2, z: (z.from + z.to) / 2 };
  const reach = Math.max(x.to - x.from, z.to - z.from) / 2 + margin;
  const beyond = spots
    .map((spot) => ({ across: spot.x - middle.x, along: spot.z - middle.z }))
    .filter(({ across, along }) => Math.hypot(across, along) > reach)
    .map(({ across, along }) => Math.floor(((Math.atan2(across, along) / Math.PI + 1) / 2) * DIRECTIONS) % DIRECTIONS);
  return new Set(beyond).size === DIRECTIONS;
}

function placeAtEdge({ x, z }: Foot, size: Vector): Part["stands"] {
  const longest = Math.max(x.to - x.from, z.to - z.from);
  return longest >= Math.max(size.x, size.z) * ALL_ALONG ? "all-along" : "at-the-edge";
}
