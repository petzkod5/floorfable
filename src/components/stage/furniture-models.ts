import { BufferAttribute, BufferGeometry, Mesh } from "three";
import type { Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { itemAt } from "../../lib/item-at.ts";
import { FURNITURE_TYPES, isLamp } from "../../lib/plan/furniture/catalog.ts";
import type { FurnitureType, ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { countertopRows } from "../../lib/plan/furniture/countertop-rows.ts";
import { cabinetShape, movedTo } from "./cabinets/cabinet-shape.ts";
import { furniturePatches } from "./indoor-light/furniture-patches.ts";
import { setPatches } from "./indoor-light/patches.ts";
import { findLamps, lampsOf, setLamps } from "./lamps.ts";
import { layTexture } from "./lay-texture.ts";
import type { PieceMove } from "./piece-moves.ts";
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
  const placed = pieces.map((piece) => placedShape(piece, models));
  const merged = mergeGeometries(placed);
  for (const shape of placed) {
    shape.dispose();
  }
  const rows = countertopRows(pieces);
  const placings = pieces.map((piece) => ({
    angle: piece.angle,
    corners: cornersIn(piece, models),
    countertopRow: rows.get(piece),
    blocksLight: !(piece.type === "product" && isLamp(piece)),
  }));
  findLamps(merged, placings);
  return setPatches(merged, furniturePatches(merged, placings));
}

export function movePiece(
  shape: BufferGeometry,
  { pieces, models }: Furnishing,
  { index, at, angle, isHidden = false }: PieceMove,
): void {
  const before = pieces.slice(0, index).reduce((sum, piece) => sum + cornersIn(piece, models), 0);
  const piece = itemAt(pieces, index);
  const moved = placedShape(movedTo(piece, { at, angle }), models);
  const place = { before, corners: cornersIn(piece, models) };
  if (isHidden) {
    moved.scale(0, 0, 0);
  }
  for (const name of ["position", "normal"]) {
    copyInto(shape.getAttribute(name), moved.getAttribute(name), place);
  }
  moved.computeBoundingSphere();
  if (moved.boundingSphere) {
    shape.boundingSphere?.union(moved.boundingSphere);
  }
  moved.dispose();
}

export function withoutPieces(
  shape: BufferGeometry,
  { pieces, models }: Furnishing,
  isLeftOut: (piece: ShownPiece) => boolean,
): BufferGeometry {
  const position = shape.getAttribute("position").clone();
  let start = 0;
  for (const piece of pieces) {
    const end = start + cornersIn(piece, models);
    for (let corner = start; corner < end && isLeftOut(piece); corner++) {
      position.setXYZ(corner, 0, 0, 0);
    }
    start = end;
  }
  const left = new BufferGeometry();
  for (const [name, attribute] of Object.entries(shape.attributes)) {
    left.setAttribute(name, name === "position" ? position : attribute);
  }
  setLamps(left, lampsOf(shape));
  return left;
}

function copyInto(whole: ShapePart, part: ShapePart, { before, corners }: { before: number; corners: number }): void {
  if (whole instanceof BufferAttribute) {
    const start = before * whole.itemSize;
    const length = corners * whole.itemSize;
    whole.array.fill(0, start, start + length);
    whole.array.set(part.array, start);
    whole.addUpdateRange(start, length);
    whole.needsUpdate = true;
  }
}

function cornersIn(piece: ShownPiece, models: FurnitureModels): number {
  return shapeOf(piece, models).getAttribute("position").count;
}

function placedShape(piece: ShownPiece, models: FurnitureModels): BufferGeometry {
  return shapeOf(piece, models).clone().rotateY(piece.angle).translate(piece.at.x, piece.bottom, piece.at.z);
}

function shapeOf(piece: ShownPiece, models: FurnitureModels): BufferGeometry {
  if (piece.type === "cabinet") {
    return cabinetShape(piece);
  }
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
