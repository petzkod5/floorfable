import { BatchedMesh, Box3, BufferGeometry, InstancedMesh, SkinnedMesh } from "three";
import type { Object3D, Scene } from "three";

import { drawWithout } from "./without.ts";

const HIGHEST = 0.001;
const bounds = new Box3();

export function liesUnderfoot(thing: Object3D): boolean {
  if (!hasShape(thing) || isPlacedElsewhere(thing)) {
    return false;
  }
  bounds.copy(findBounds(thing.geometry));
  return !bounds.isEmpty() && bounds.applyMatrix4(thing.matrixWorld).max.y < HIGHEST;
}

export function drawWithoutGround(scene: Scene, draw: () => void): void {
  const ground: Object3D[] = [];
  scene.traverseVisible((thing) => {
    if (liesUnderfoot(thing)) {
      ground.push(thing);
    }
  });
  drawWithout(ground, draw);
}

function hasShape(thing: Object3D): thing is Object3D & { geometry: BufferGeometry } {
  return "geometry" in thing && thing.geometry instanceof BufferGeometry;
}

function isPlacedElsewhere(thing: Object3D): boolean {
  return thing instanceof InstancedMesh || thing instanceof BatchedMesh || thing instanceof SkinnedMesh;
}

function findBounds(geometry: BufferGeometry): Box3 {
  if (!geometry.boundingBox) {
    geometry.computeBoundingBox();
  }
  return geometry.boundingBox ?? new Box3();
}
