import { itemAt } from "../../item-at.ts";
import { cross, lengthOf, subtract, toUnit } from "./vector.ts";
import type { Vector } from "./vector.ts";

export type TexturePoint = { x: number; y: number };
export type Vertex = { point: Vector; normal: Vector; onTexture: TexturePoint };
export type Triangle = readonly [number, number, number];
export type Mesh = { vertices: readonly Vertex[]; triangles: readonly Triangle[] };

export type Bounds = { min: Vector; max: Vector; size: Vector };
export type Face = { normal: Vector; area: number };

type Change = (vector: Vector) => Vector;

export function changeMesh(mesh: Mesh, changePoint: Change, changeNormal: Change = changePoint): Mesh {
  const vertices = mesh.vertices.map(({ point, normal, onTexture }) => ({
    point: changePoint(point),
    normal: toUnit(changeNormal(normal)),
    onTexture,
  }));
  return { vertices, triangles: mesh.triangles };
}

export function boundsOf({ vertices }: Mesh): Bounds {
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const { point } of vertices) {
    for (const axis of ["x", "y", "z"] as const) {
      min[axis] = Math.min(min[axis], point[axis]);
      max[axis] = Math.max(max[axis], point[axis]);
    }
  }
  return { min, max, size: subtract(max, min) };
}

export function facesOf({ vertices, triangles }: Mesh): Face[] {
  return triangles.map(([first, second, third]) => {
    const start = itemAt(vertices, first).point;
    const across = cross(
      subtract(itemAt(vertices, second).point, start),
      subtract(itemAt(vertices, third).point, start),
    );
    return { normal: toUnit(across), area: lengthOf(across) / 2 };
  });
}

export function keepUsedVertices({ vertices, triangles }: Mesh): Mesh {
  const used = [...new Set(triangles.flat())];
  const places = new Map(used.map((index, place) => [index, place]));
  const placeOf = (index: number): number => places.get(index) ?? 0;
  return {
    vertices: used.map((index) => itemAt(vertices, index)),
    triangles: triangles.map(([first, second, third]) => [placeOf(first), placeOf(second), placeOf(third)]),
  };
}
