import { Box3, BufferGeometry, Vector3 } from "three";
import type { Mesh, Texture } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { ReadyModel } from "../../../lib/store-models.ts";
import { readModelFiles } from "../../model-files/read-model-files.ts";
import type { ModelFiles } from "../../model-files/read-model-files.ts";
import { UndrawableError } from "../../model-files/undrawable-error.ts";
import { withoutShades } from "./shades/model-shades.ts";
import { StoreModelMaterial } from "./store-model-material.ts";

export type StoreModel = {
  shape: BufferGeometry;
  size: Vector3;
  material: StoreModelMaterial;
  map: Texture;
  picture: ImageBitmap;
};
export type StoreModels = ReadonlyMap<string, StoreModel>;

const PARTS = ["position", "normal", "uv"];
const MOST_OFF = 0.02;
const LEAST_NOTICED = 0.005;
const SHARPNESS_AT_AN_ANGLE = 4;

export async function readStoreModel(files: ModelFiles, { size }: ReadyModel): Promise<StoreModel> {
  const { scene, meshes, map, picture } = await readModelFiles(files);
  scene.updateMatrixWorld(true);
  const shape = joined(meshes);
  const bounds = boundsOf(shape);
  if (!fits(bounds, new Vector3(size.width, size.height, size.depth))) {
    throw new UndrawableError("This model can't be drawn: it doesn't have the size that the catalog says.");
  }
  map.anisotropy = SHARPNESS_AT_AN_ANGLE;
  return {
    shape: withoutShades(shape),
    size: bounds.getSize(new Vector3()),
    material: new StoreModelMaterial(map),
    map,
    picture,
  };
}

export function releaseFromCard({ shape, material, map }: StoreModel): void {
  shape.dispose();
  material.dispose();
  map.dispose();
}

function boundsOf(shape: BufferGeometry): Box3 {
  shape.computeBoundingBox();
  return shape.boundingBox ?? new Box3();
}

function joined(meshes: Mesh[]): BufferGeometry {
  const parts = meshes.map((mesh) => placedPart(mesh));
  const isIndexed = parts.every(({ index }) => index !== null);
  return mergeGeometries(isIndexed ? parts : parts.map((part) => (part.index ? part.toNonIndexed() : part)));
}

function placedPart({ geometry, matrixWorld }: Mesh): BufferGeometry {
  const part = new BufferGeometry().setIndex(geometry.index);
  for (const name of PARTS) {
    if (!geometry.hasAttribute(name)) {
      throw new UndrawableError(`This model can't be drawn: its shape has no ${name}.`);
    }
    part.setAttribute(name, geometry.getAttribute(name).clone());
  }
  return part.applyMatrix4(matrixWorld);
}

function fits({ min, max }: Box3, { x: width, y: height, z: depth }: Vector3): boolean {
  return (
    isClose(min.x + width / 2, width) &&
    isClose(max.x - width / 2, width) &&
    isClose(min.y, height) &&
    isClose(max.y - height, height) &&
    isClose(min.z + depth / 2, depth) &&
    isClose(max.z - depth / 2, depth)
  );
}

function isClose(off: number, side: number): boolean {
  return Math.abs(off) <= Math.max(LEAST_NOTICED, (side * MOST_OFF) / 2);
}
