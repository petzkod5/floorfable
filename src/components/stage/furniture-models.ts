import { BufferAttribute, BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { itemAt } from "../../lib/item-at.ts";
import { isLamp } from "../../lib/plan/furniture/catalog.ts";
import type { ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { countertopRows } from "../../lib/plan/furniture/countertop-rows.ts";
import { movedTo } from "./cabinets/cabinet-shape.ts";
import { patchesOfModels } from "./indoor-light/furniture-patches.ts";
import { setPatches } from "./indoor-light/patches.ts";
import { findLamps, lampsOf, setLamps } from "./lamps.ts";
import type { PieceMove } from "./piece-moves.ts";
import { hasTub, shapeOf, splashCornersIn } from "./piece-shape.ts";
import { cornersIn, placeModel, shrinkToNothing, sphereAround } from "./place-model.ts";
import type { FurnitureModels } from "./product-shape.ts";

export type { FurnitureModels } from "./product-shape.ts";
type Furnishing = { pieces: ShownPiece[]; models: FurnitureModels };
type ShapePart = ReturnType<BufferGeometry["getAttribute"]>;

export function furnitureShape(pieces: ShownPiece[], models: FurnitureModels): BufferGeometry {
  if (pieces.length === 0) {
    return new BufferGeometry();
  }
  const rows = countertopRows(pieces);
  const placed = pieces.map((piece) => {
    const model = shapeOf(piece, models);
    return {
      model,
      at: piece.at,
      angle: piece.angle,
      bottom: piece.bottom,
      corners: cornersIn(model),
      splashCorners: splashCornersIn(piece),
      splashRuns: piece.splash?.runs ?? [],
      countertopRow: rows.get(piece),
      countertopAt: piece.height,
      hasBasins: piece.type === "cabinet" && piece.vanity !== undefined,
      hasTub: hasTub(piece),
      blocksLight: !(piece.type === "product" && isLamp(piece)),
    };
  });
  const shape = mergeGeometries(placed.map(({ model }) => model));
  let start = 0;
  for (const one of placed) {
    placeModel(shape, one, start);
    start += one.corners;
  }
  findLamps(shape, placed);
  return setPatches(shape, patchesOfModels(placed));
}

export function movePiece(
  shape: BufferGeometry,
  { pieces, models }: Furnishing,
  { index, at, angle, bottom, isHidden = false }: PieceMove,
): void {
  const start = pieces.slice(0, index).reduce((sum, piece) => sum + cornersIn(shapeOf(piece, models)), 0);
  const piece = itemAt(pieces, index);
  const corners = cornersIn(shapeOf(piece, models));
  const model = shapeOf(movedTo(piece, { at, angle }), models);
  shrinkToNothing(shape, start, corners);
  if (!isHidden) {
    placeModel(shape, { model, at, angle, bottom: bottom ?? piece.bottom }, start);
  }
  for (const name of ["position", "normal"]) {
    sendAgain(shape.getAttribute(name), start, corners);
  }
  shape.boundingSphere?.union(sphereAround(shape, start, cornersIn(model)));
}

export function withoutPieces(
  shape: BufferGeometry,
  { pieces, models }: Furnishing,
  isLeftOut: (piece: ShownPiece) => boolean,
): BufferGeometry {
  const position = shape.getAttribute("position").clone();
  let start = 0;
  for (const piece of pieces) {
    const end = start + cornersIn(shapeOf(piece, models));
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

function sendAgain(part: ShapePart, start: number, count: number): void {
  if (part instanceof BufferAttribute) {
    part.addUpdateRange(start * part.itemSize, count * part.itemSize);
    part.needsUpdate = true;
  }
}
