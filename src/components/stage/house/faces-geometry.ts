import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three";

import type { Face } from "../../../lib/house/faces.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { FOAM } from "../stage-colors.ts";

const LEVEL = 0.999;
const PLAIN = new Color(FOAM).toArray();

export function facesGeometry(faces: Face[]): BufferGeometry {
  const places: number[] = [];
  const normals: number[] = [];
  const textures: number[] = [];
  for (const face of faces) {
    const corners = face.map(({ x, y, z }) => new Vector3(x, y, z));
    const normal = normalOf(corners);
    const { across, up } = directionsOn(normal);
    for (const corner of fanOut(corners)) {
      places.push(...corner.toArray());
      normals.push(...normal.toArray());
      textures.push(corner.dot(across), corner.dot(up));
    }
  }
  return new BufferGeometry()
    .setAttribute("position", new Float32BufferAttribute(places, 3))
    .setAttribute("normal", new Float32BufferAttribute(normals, 3))
    .setAttribute(
      "color",
      new Float32BufferAttribute(
        places.map((_, index) => itemAt(PLAIN, index % 3)),
        3,
      ),
    )
    .setAttribute("uv", new Float32BufferAttribute(textures, 2));
}

function fanOut(corners: Vector3[]): Vector3[] {
  return corners.slice(2).flatMap((corner, index) => [itemAt(corners, 0), itemAt(corners, index + 1), corner]);
}

function normalOf(corners: Vector3[]): Vector3 {
  const sum = new Vector3();
  for (const [index, corner] of corners.entries()) {
    sum.add(corner.clone().cross(itemAt(corners, (index + 1) % corners.length)));
  }
  return sum.normalize();
}

function directionsOn(normal: Vector3): { across: Vector3; up: Vector3 } {
  if (Math.abs(normal.y) > LEVEL) {
    return { across: new Vector3(1, 0, 0), up: new Vector3(0, 0, 1) };
  }
  const across = new Vector3(0, 1, 0).cross(normal).normalize();
  return { across, up: normal.clone().cross(across).normalize() };
}
