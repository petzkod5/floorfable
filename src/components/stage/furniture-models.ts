import { BufferGeometry, Mesh } from "three";
import type { Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { FURNITURE_TYPES } from "../../lib/plan/furniture/catalog.ts";
import type { FurnitureType, ShownPiece } from "../../lib/plan/furniture/catalog.ts";
import { productBlock } from "./product-block.ts";

export type FurnitureModels = Map<FurnitureType, BufferGeometry>;

export async function readModels(gltf: string): Promise<FurnitureModels> {
  const { scene } = await new GLTFLoader().parseAsync(gltf, "");
  return new Map(
    FURNITURE_TYPES.map((type) => {
      const mesh = scene.getObjectByName(type);
      if (!isMesh(mesh)) {
        throw new TypeError(`The furniture file has no ${type}.`);
      }
      return [type, shadeEachFace(mesh.geometry)];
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
  const placed = pieces.map((piece) =>
    shapeOf(piece, models).rotateY(piece.angle).translate(piece.at.x, 0, piece.at.z),
  );
  const merged = mergeGeometries(placed);
  for (const shape of placed) {
    shape.dispose();
  }
  return merged;
}

function shapeOf(piece: ShownPiece, models: FurnitureModels): BufferGeometry {
  return piece.type === "product" ? productBlock(piece) : modelOf(piece.type, models).clone();
}

function modelOf(type: FurnitureType, models: FurnitureModels): BufferGeometry {
  const model = models.get(type);
  if (!model) {
    throw new Error(`There is no model of a ${type}.`);
  }
  return model;
}

function shadeEachFace(model: BufferGeometry): BufferGeometry {
  const shape = model.toNonIndexed();
  shape.computeVertexNormals();
  return withoutEmptyFaces(shape);
}

function withoutEmptyFaces(shape: BufferGeometry): BufferGeometry {
  const normal = shape.getAttribute("normal");
  const corners = Array.from({ length: normal.count }, (_, corner) => corner);
  const facingSomewhere = corners.filter(
    (corner) => normal.getX(corner) !== 0 || normal.getY(corner) !== 0 || normal.getZ(corner) !== 0,
  );
  return shape.setIndex(facingSomewhere).toNonIndexed();
}
