import { Sphere, Vector3 } from "three";
import type { BufferGeometry } from "three";

import type { Place } from "../../lib/plan/furniture/arrange.ts";

type PlacedModel = Place & { model: BufferGeometry; bottom: number };

export function cornersIn(model: BufferGeometry): number {
  return model.getAttribute("position").count;
}

export function placeModel(shape: BufferGeometry, { model, at, angle, bottom }: PlacedModel, start: number): void {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const position = model.getAttribute("position");
  const normal = model.getAttribute("normal");
  const placed = shape.getAttribute("position");
  const facing = shape.getAttribute("normal");
  for (let corner = 0; corner < position.count; corner++) {
    const x = position.getX(corner);
    const y = position.getY(corner) + bottom;
    const z = position.getZ(corner);
    placed.setXYZ(start + corner, x * cos + z * sin + at.x, y, z * cos - x * sin + at.z);
    const toX = normal.getX(corner);
    const toZ = normal.getZ(corner);
    facing.setXYZ(start + corner, toX * cos + toZ * sin, normal.getY(corner), toZ * cos - toX * sin);
  }
}

export function shrinkToNothing(shape: BufferGeometry, start: number, count: number): void {
  for (const part of [shape.getAttribute("position"), shape.getAttribute("normal")]) {
    for (let corner = start; corner < start + count; corner++) {
      part.setXYZ(corner, 0, 0, 0);
    }
  }
}

export function sphereAround(shape: BufferGeometry, start: number, count: number): Sphere {
  const position = shape.getAttribute("position");
  return new Sphere().setFromPoints(
    Array.from({ length: count }, (_, corner) => new Vector3().fromBufferAttribute(position, start + corner)),
  );
}
