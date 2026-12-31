import { MeshoptSimplifier } from "meshoptimizer/simplifier";
import type { SimplifierFlags } from "meshoptimizer/simplifier";

import { BrokenModelError } from "../broken-model-error.ts";
import { keepUsedVertices } from "./mesh.ts";
import type { Mesh, Triangle } from "./mesh.ts";

export const MAX_TRIANGLES = 20_000;

type Pass = { flags: SimplifierFlags[]; maxError: number };

const CAREFUL: Pass = { flags: ["Prune"], maxError: 0.02 };
const ACROSS_SEAMS: Pass = { flags: ["Prune", "Permissive"], maxError: 1 };
const ATTRIBUTE_WEIGHTS = [0.5, 0.5, 0.5, 1, 1];

export async function simplify(mesh: Mesh): Promise<Mesh> {
  if (mesh.triangles.length <= MAX_TRIANGLES) {
    return mesh;
  }
  await MeshoptSimplifier.ready;
  const careful = reduce(mesh, CAREFUL);
  const simpler = careful.length <= MAX_TRIANGLES ? careful : reduce(mesh, ACROSS_SEAMS);
  if (simpler.length > MAX_TRIANGLES || simpler.length === 0) {
    throw new BrokenModelError(`The shape can't be simplified to ${MAX_TRIANGLES} triangles.`);
  }
  return keepUsedVertices({ vertices: mesh.vertices, triangles: simpler });
}

function reduce({ vertices, triangles }: Mesh, { flags, maxError }: Pass): Triangle[] {
  const points = new Float32Array(vertices.flatMap(({ point: { x, y, z } }) => [x, y, z]));
  const extras = new Float32Array(
    vertices.flatMap(({ normal, onTexture }) => [normal.x, normal.y, normal.z, onTexture.x, onTexture.y]),
  );
  const [corners] = MeshoptSimplifier.simplifyWithAttributes(
    new Uint32Array(triangles.flat()),
    points,
    3,
    extras,
    ATTRIBUTE_WEIGHTS.length,
    ATTRIBUTE_WEIGHTS,
    null,
    MAX_TRIANGLES * 3,
    maxError,
    flags,
  );
  return toTriangles(corners);
}

function toTriangles(corners: Uint32Array): Triangle[] {
  return Array.from({ length: corners.length / 3 }, (_, row) => {
    const [first = 0, second = 0, third = 0] = corners.subarray(row * 3, row * 3 + 3);
    return [first, second, third];
  });
}
