import { itemAt } from "../../item-at.ts";
import { joinCorners } from "../mesh/join-corners.ts";
import { facesOf, keepUsedVertices } from "../mesh/mesh.ts";
import type { Mesh, TexturePoint, Triangle, Vertex } from "../mesh/mesh.ts";
import { itemWithMost, sumOf } from "../tally.ts";
import type { Tabletop } from "./find-tabletop.ts";
import type { Part } from "./parts-above.ts";

type Patch = { height: number; onTexture: TexturePoint };

const UP = { x: 0, y: 1, z: 0 };

export function takeOff(mesh: Mesh, { height, surface }: Tabletop, parts: readonly Part[]): Mesh {
  const names = joinCorners(mesh);
  const pieces = Map.groupBy(names.keys(), (corner) => itemAt(names, corner));
  const patch = { height, onTexture: plainestPlace(surface) };
  let table = mesh;
  for (const part of parts) {
    const own = new Set([...part.corners].map((corner) => itemAt(names, corner)));
    const isLoose = [...own].every((name) => (pieces.get(name) ?? []).every((corner) => belongsTo(part, mesh, corner)));
    table = isLoose ? dropPieces(table, names, own) : closeOver(table, part, patch);
  }
  return keepUsedVertices(table);
}

function dropPieces(mesh: Mesh, names: readonly number[], dropped: ReadonlySet<number>): Mesh {
  return { ...mesh, triangles: mesh.triangles.filter(([corner]) => !dropped.has(names[corner] ?? -1)) };
}

function belongsTo({ corners, foot }: Part, { vertices }: Mesh, corner: number): boolean {
  return corners.has(corner) || isOver(foot, itemAt(vertices, corner));
}

function isOver({ x, z }: Part["foot"], { point }: Vertex): boolean {
  return point.x >= x.from && point.x <= x.to && point.z >= z.from && point.z <= z.to;
}

function closeOver(mesh: Mesh, { corners, foot }: Part, patch: Patch): Mesh {
  const vertices = mesh.vertices.map((vertex, corner) =>
    !corners.has(corner) && isOver(foot, vertex) ? lower(vertex, patch.height) : vertex,
  );
  const middle = { x: (foot.x.from + foot.x.to) / 2, z: (foot.z.from + foot.z.to) / 2 };
  const triangles = mesh.triangles.flatMap((triangle): Triangle[] => {
    const kept = triangle.filter((corner) => !corners.has(corner));
    if (kept.length === 3) {
      return [triangle];
    }
    if (kept.length < 2) {
      return [];
    }
    const rim = kept.map((corner) => itemAt(vertices, corner).point);
    const y = Math.min(...rim.map((point) => point.y));
    const start = vertices.length;
    const [first, second, third] = triangle.map((corner) =>
      corners.has(corner) ? { ...middle, y } : itemAt(vertices, corner).point,
    );
    for (const point of [first, second, third]) {
      vertices.push({ point: point ?? { ...middle, y }, normal: UP, onTexture: patch.onTexture });
    }
    return [[start, start + 1, start + 2]];
  });
  return { vertices, triangles };
}

function lower(vertex: Vertex, height: number): Vertex {
  return { ...vertex, point: { ...vertex.point, y: Math.min(vertex.point.y, height) } };
}

function plainestPlace(surface: Mesh): TexturePoint {
  const faces = facesOf(surface);
  const largest = itemWithMost(surface.triangles.keys(), (index) => itemAt(faces, index).area);
  const places = itemAt(surface.triangles, largest).map((corner) => itemAt(surface.vertices, corner).onTexture);
  return { x: sumOf(places, ({ x }) => x) / 3, y: sumOf(places, ({ y }) => y) / 3 };
}
