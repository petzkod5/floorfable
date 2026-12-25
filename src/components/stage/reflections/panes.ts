import { BufferGeometry, Mesh, Plane, Vector3 } from "three";
import type { Material, Object3D, Scene } from "three";

import { GlassMaterial } from "../glass-material.ts";
import { MirrorMaterial } from "../mirror-material.ts";

export type Pane = Mesh<BufferGeometry, Material>;
export type PaneFace = { pane: Pane; plane: Plane; corners: Vector3[]; middle: Vector3 };

const ACROSS = [
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
];
const CLOSEST = 0.03;

export function findPanes(scene: Scene, hasGlass: boolean): Pane[] {
  const panes: Pane[] = [];
  scene.traverseVisible((thing) => {
    if (isPane(thing, hasGlass)) {
      panes.push(thing);
    }
  });
  return panes;
}

export function faceToward(eye: Vector3, pane: Pane): PaneFace | null {
  const { x: halfWidth, y: halfHeight, z: halfDepth } = halfSizeOf(pane);
  const side = pane.worldToLocal(eye.clone()).z < 0 ? -1 : 1;
  const place = (x: number, y: number): Vector3 =>
    pane.localToWorld(new Vector3(x * halfWidth, y * halfHeight, side * halfDepth));
  const middle = place(0, 0);
  const normal = new Vector3(0, 0, side).transformDirection(pane.matrixWorld);
  const plane = new Plane().setFromNormalAndCoplanarPoint(normal, middle);
  const isBackOfMirror = side < 0 && pane.material instanceof MirrorMaterial;
  if (isBackOfMirror || plane.distanceToPoint(eye) < CLOSEST) {
    return null;
  }
  return { pane, plane, middle, corners: ACROSS.map(({ x, y }) => place(x, y)) };
}

function halfSizeOf({ geometry }: Pane): Vector3 {
  if (!geometry.boundingBox) {
    geometry.computeBoundingBox();
  }
  return geometry.boundingBox?.max ?? new Vector3();
}

function isPane(thing: Object3D, hasGlass: boolean): thing is Pane {
  return (
    thing instanceof Mesh &&
    thing.geometry instanceof BufferGeometry &&
    (thing.material instanceof MirrorMaterial || (hasGlass && thing.material instanceof GlassMaterial))
  );
}
