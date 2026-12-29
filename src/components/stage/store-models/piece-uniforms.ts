import { Matrix4, Vector3 } from "three";
import type { Object3D } from "three";
import { uniform } from "three/tsl";

import { StoreGlass } from "./store-glass.ts";
import { StorePiece } from "./store-piece.ts";

const UNLIT = new Matrix4().makeScale(0, 0, 0);
const UNIT = new Vector3(1, 1, 1);

export const sizeHere = uniform(new Vector3(1, 1, 1)).onObjectUpdate(
  ({ object }) => pieceIn(object)?.modelSize ?? UNIT,
);
export const spotsHere = {
  x: uniform(new Matrix4()).onObjectUpdate(({ object }) => pieceIn(object)?.spots()?.x ?? UNLIT),
  y: uniform(new Matrix4()).onObjectUpdate(({ object }) => pieceIn(object)?.spots()?.y ?? UNLIT),
  z: uniform(new Matrix4()).onObjectUpdate(({ object }) => pieceIn(object)?.spots()?.z ?? UNLIT),
};

function pieceIn(object: Object3D | null): StorePiece | null {
  const piece = object instanceof StoreGlass ? object.parent : object;
  return piece instanceof StorePiece ? piece : null;
}
