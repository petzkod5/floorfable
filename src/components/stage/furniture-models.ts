import { BufferAttribute, BufferGeometry, Mesh } from "three";
import type { Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { itemAt } from "../../lib/item-at.ts";
import { FURNITURE_TYPES } from "../../lib/plan/furniture/catalog.ts";
import type { FurnitureType, ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { patchesOfModels } from "./indoor-light/furniture-patches.ts";
import { setPatches } from "./indoor-light/patches.ts";
import { findLamps } from "./lamps.ts";
import { layTexture } from "./lay-texture.ts";
import type { PieceMove } from "./piece-moves.ts";
import { cornersIn, placeModel, shrinkToNothing, sphereAround } from "./place-model.ts";
import { productShape } from "./product-shape.ts";
import type { FurnitureModels } from "./product-shape.ts";

export type { FurnitureModels } from "./product-shape.ts";
type Furnishing = { pieces: ShownPiece[]; models: FurnitureModels };
type ShapePart = ReturnType<BufferGeometry["getAttribute"]>;

const FINISH_IN_FILE = "_finish";

export async function readModels(gltf: string): Promise<FurnitureModels> {
  const { scene } = await new GLTFLoader().parseAsync(gltf, "");
  return new Map(
    FURNITURE_TYPES.map((type) => {
      const mesh = scene.getObjectByName(type);
      if (!isMesh(mesh)) {
        throw new TypeError(`The furniture file has no ${type}.`);
      }
      return [type, shadeEachFace(nameFinish(mesh.geometry))];
    }),
  );
}

function isMesh(object: Object3D | undefined): object is Mesh {
  return object instanceof Mesh;
}

export function furnitureShape(pieces: ShownPiece[], models: FurnitureModels): BufferGeometry {
  if (pieces.length === 0) {
    return new BufferGeometry();
  }
  const placed = pieces.map((piece) => ({ model: shapeOf(piece, models), at: piece.at, angle: piece.angle }));
  const shape = mergeGeometries(placed.map(({ model }) => model));
  let start = 0;
  for (const one of placed) {
    placeModel(shape, one, start);
    start += cornersIn(one.model);
  }
  findLamps(
    shape,
    placed.map(({ model }) => ({ corners: cornersIn(model) })),
  );
  return setPatches(shape, patchesOfModels(placed));
}

export function movePiece(
  shape: BufferGeometry,
  { pieces, models }: Furnishing,
  { index, at, angle, isHidden = false }: PieceMove,
): void {
  const start = pieces.slice(0, index).reduce((sum, piece) => sum + cornersIn(shapeOf(piece, models)), 0);
  const model = shapeOf(itemAt(pieces, index), models);
  if (isHidden) {
    shrinkToNothing(shape, start, cornersIn(model));
  } else {
    placeModel(shape, { model, at, angle }, start);
  }
  for (const name of ["position", "normal"]) {
    sendAgain(shape.getAttribute(name), start, cornersIn(model));
  }
  shape.boundingSphere?.union(sphereAround(shape, start, cornersIn(model)));
}

function sendAgain(part: ShapePart, start: number, count: number): void {
  if (part instanceof BufferAttribute) {
    part.addUpdateRange(start * part.itemSize, count * part.itemSize);
    part.needsUpdate = true;
  }
}

function shapeOf(piece: ShownPiece, models: FurnitureModels): BufferGeometry {
  return piece.type === "product" ? productShape(piece, models) : modelOf(piece.type, models);
}

function modelOf(type: FurnitureType, models: FurnitureModels): BufferGeometry {
  const model = models.get(type);
  if (!model) {
    throw new Error(`There is no model of a ${type}.`);
  }
  return model;
}

function nameFinish(model: BufferGeometry): BufferGeometry {
  return model.setAttribute("finish", model.getAttribute(FINISH_IN_FILE)).deleteAttribute(FINISH_IN_FILE);
}

export function shadeEachFace(model: BufferGeometry): BufferGeometry {
  const shape = model.toNonIndexed();
  shape.computeVertexNormals();
  return layTexture(withoutEmptyFaces(shape));
}

function withoutEmptyFaces(shape: BufferGeometry): BufferGeometry {
  const normal = shape.getAttribute("normal");
  const corners = Array.from({ length: normal.count }, (_, corner) => corner);
  const facingSomewhere = corners.filter(
    (corner) => normal.getX(corner) !== 0 || normal.getY(corner) !== 0 || normal.getZ(corner) !== 0,
  );
  return shape.setIndex(facingSomewhere).toNonIndexed();
}
