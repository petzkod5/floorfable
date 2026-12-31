import { Box3, BufferAttribute, Triangle, Vector3 } from "three";
import type { BufferGeometry } from "three";

import { itemAt } from "../../lib/item-at.ts";

type Face = { corners: Vector3[]; normal: Vector3; area: number };
export type Axis = (typeof AXES)[number];

const AXES = ["x", "y", "z"] as const;
const UNIT = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) };
const FULL_PANEL = 0.8;

export function layTexture(shape: BufferGeometry, grain?: Axis): BufferGeometry {
  const faces = facesOf(shape);
  const grains = new Map(
    grain ? faces.map((face) => [face, alongOr(grain, face)]) : joinPanels(faces).flatMap((panel) => grainsOf(panel)),
  );
  const spots = faces.flatMap((face) => spotsOn(face, grains.get(face) ?? longerSide([face])));
  return shape.setAttribute("uv", new BufferAttribute(new Float32Array(spots), 2));
}

function facesOf(shape: BufferGeometry): Face[] {
  const position = shape.getAttribute("position");
  return Array.from({ length: position.count / 3 }, (_, face) => {
    const triangle = new Triangle().setFromAttributeAndIndices(position, face * 3, face * 3 + 1, face * 3 + 2);
    return {
      corners: [triangle.a, triangle.b, triangle.c],
      normal: triangle.getNormal(new Vector3()),
      area: triangle.getArea(),
    };
  });
}

function joinPanels(faces: Face[]): Face[][] {
  const touching = new Map<string, Face[]>();
  for (const face of faces) {
    for (const key of cornerKeys(face)) {
      const others = touching.get(key) ?? [];
      others.push(face);
      touching.set(key, others);
    }
  }
  const left = new Set(faces);
  return faces.flatMap((face) => (left.has(face) ? [takePanel(face, touching, left)] : []));
}

function takePanel(first: Face, touching: Map<string, Face[]>, left: Set<Face>): Face[] {
  const panel = [first];
  left.delete(first);
  for (const face of panel) {
    for (const other of cornerKeys(face).flatMap((key) => touching.get(key) ?? [])) {
      if (left.delete(other)) {
        panel.push(other);
      }
    }
  }
  return panel;
}

function cornerKeys({ corners, normal }: Face): string[] {
  const facing = normal.toArray().map((part) => Math.round(part * 10));
  return corners.map((corner) => [...corner.toArray().map((part) => Math.round(part * 10_000)), ...facing].join(" "));
}

function grainsOf(panel: Face[]): [Face, Axis][] {
  const isFull = panel.reduce((sum, { area }) => sum + area, 0) >= FULL_PANEL * boxAround(panel).area;
  return panel.map((face) => [face, longerSide(isFull ? panel : [face])]);
}

function alongOr(grain: Axis, face: Face): Axis {
  return mostFaced(face.normal) === grain ? longerSide([face]) : grain;
}

function longerSide(faces: Face[]): Axis {
  const { sides, size } = boxAround(faces);
  const [first, second] = [itemAt(sides, 0), itemAt(sides, 1)];
  return size[first] >= size[second] ? first : second;
}

function boxAround(faces: Face[]): { sides: Axis[]; size: Vector3; area: number } {
  const size = new Box3().setFromPoints(faces.flatMap(({ corners }) => corners)).getSize(new Vector3());
  const facing = mostFaced(itemAt(faces, 0).normal);
  const sides = AXES.filter((axis) => axis !== facing);
  return { sides, size, area: sides.reduce((area, side) => area * size[side], 1) };
}

function mostFaced(normal: Vector3): Axis {
  return itemAt(
    AXES.toSorted((one, other) => Math.abs(normal[other]) - Math.abs(normal[one])),
    0,
  );
}

function spotsOn({ corners, normal }: Face, grain: Axis): number[] {
  const along = UNIT[grain].clone().projectOnPlane(normal).normalize();
  const across = normal.clone().cross(along);
  return corners.flatMap((corner) => [corner.dot(along), corner.dot(across)]);
}
