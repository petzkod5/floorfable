import { Matrix4, Vector2, Vector3 } from "three";
import type { Object3D } from "three";
import { uniform } from "three/tsl";

import { StorePiece } from "./store-piece.ts";

const UNLIT = new Matrix4().makeScale(0, 0, 0);
const NO_SHADE = new Vector2(0, 0);
const UNIT = new Vector3(1, 1, 1);

export const sizeHere = uniform(new Vector3(1, 1, 1)).onObjectUpdate(
  ({ object }) => pieceIn(object)?.modelSize ?? UNIT,
);
export const shadeHere = uniform(new Vector2()).onObjectUpdate(({ object }) => pieceIn(object)?.shade ?? NO_SHADE);
export const spotsHere = {
  x: uniform(new Matrix4()).onObjectUpdate(({ object }) => pieceIn(object)?.spots()?.x ?? UNLIT),
  y: uniform(new Matrix4()).onObjectUpdate(({ object }) => pieceIn(object)?.spots()?.y ?? UNLIT),
  z: uniform(new Matrix4()).onObjectUpdate(({ object }) => pieceIn(object)?.spots()?.z ?? UNLIT),
};

function pieceIn(object: Object3D | null): StorePiece | null {
  return object instanceof StorePiece ? object : null;
}
