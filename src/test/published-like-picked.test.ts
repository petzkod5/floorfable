import { BufferGeometry, Group, Matrix3, Mesh, Vector3 } from "three";
import type { BufferAttribute, InterleavedBufferAttribute, Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";

import { splitGlass } from "../../services/catalog/src/models/shape/glass.ts";
import { readShape } from "../../services/catalog/src/models/shape/read-shape.ts";
import type { Shape } from "../../services/catalog/src/models/shape/shape.ts";
import { turnShape } from "../../services/catalog/src/models/shape/turn-shape.ts";
import { writeShape } from "../../services/catalog/src/models/shape/write-shape.ts";
import { makeBox, withParts } from "../../services/catalog/test/support/make-box.ts";
import { turnModel } from "../components/admin/models/draft-model.ts";
import { packGlass } from "../lib/glass-marks.ts";
import { itemAt } from "../lib/item-at.ts";

const SLANTED = { mesh: 0, translation: [0.4, 0, -0.2], rotation: [0, 0.6, 0, 0.8] };
const MIRRORED = { mesh: 0, matrix: [0, 0, 0.6, 0, 0, 0.7, 0, 0, 1.2, 0, 0, 0, -0.5, 0.1, 0.3, 1] };
const NODES = [{ children: [1, 2], scale: [1.5, 1, 1] }, SLANTED, MIRRORED];

async function drawn(file: Buffer, quarterTurns: number): Promise<number[]> {
  const { scene } = await new GLTFLoader().parseAsync(new Uint8Array(file).buffer, "");
  const turned = new Group().add(scene);
  const root = new Group().add(turned);
  turnModel({ root, turned }, quarterTurns);
  root.updateMatrixWorld(true);
  const numbers: number[] = [];
  root.traverse((object) => {
    if (isMesh(object)) {
      numbers.push(...trianglesOf(object));
    }
  });
  return numbers;
}

function isMesh(object: Object3D): object is Mesh {
  return object instanceof Mesh && object.geometry instanceof BufferGeometry;
}

function trianglesOf({ matrixWorld, geometry }: Mesh): number[] {
  const toWorld = new Matrix3().getNormalMatrix(matrixWorld);
  const order = matrixWorld.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
  const corners = [...(geometry.index?.array ?? [])];
  return corners.flatMap((_, place) => {
    const corner = itemAt(corners, place - (place % 3) + itemAt(order, place % 3));
    const read = (name: string): Vector3 => vectorAt(geometry.getAttribute(name), corner);
    return [
      ...read("position").applyMatrix4(matrixWorld).toArray(),
      ...read("normal").applyMatrix3(toWorld).normalize().toArray(),
      ...read("uv").toArray().slice(0, 2),
    ];
  });
}

function vectorAt(attribute: BufferAttribute | InterleavedBufferAttribute, corner: number): Vector3 {
  return new Vector3(
    attribute.getX(corner),
    attribute.getY(corner),
    attribute.itemSize > 2 ? attribute.getZ(corner) : 0,
  );
}

function pointsOf(shape: Shape | null): unknown[] {
  return (shape?.triangles ?? []).map((triangle) => triangle.map((corner) => shape?.corners[corner]));
}

describe("publishing a picked model", () => {
  it("gives exactly what was seen in Admin, after every turn", async () => {
    const draft = withParts(makeBox({ x: 1.3, y: 0.8, z: 0.5 }), { nodes: NODES });
    const differences = await Promise.all(
      [0, 1, 2, 3].map(async (turns) => {
        const seen = await drawn(draft, turns);
        const published = await drawn(writeShape({ solid: turnShape(readShape(draft), turns), glass: null }), 0);
        return Math.max(...seen.map((value, index) => Math.abs(value - itemAt(published, index))));
      }),
    );

    expect(Math.max(...differences)).toBeLessThan(1e-6);
  });

  it("makes glass of exactly the triangles that were marked in Admin", () => {
    const shape = readShape(makeBox({ x: 1, y: 1, z: 1 }));
    const marked = new Set([0, 7, 8, 11]);
    const { solid, glass } = splitGlass(shape, packGlass({ marked, triangles: shape.triangles.length }));
    const points = pointsOf(shape);

    expect(pointsOf(glass)).toStrictEqual(points.filter((_, triangle) => marked.has(triangle)));
    expect(pointsOf(solid)).toStrictEqual(points.filter((_, triangle) => !marked.has(triangle)));
  });
});
