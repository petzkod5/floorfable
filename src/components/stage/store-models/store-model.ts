import { Box3, BufferGeometry, Material, Vector3 } from "three";
import type { Mesh, Texture } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { ReadyModel } from "../../../lib/store-models.ts";
import { readModelFiles } from "../../model-files/read-model-files.ts";
import type { ModelFiles } from "../../model-files/read-model-files.ts";
import { UndrawableError } from "../../model-files/undrawable-error.ts";
import { withoutShades } from "./shades/model-shades.ts";
import { splitGlass } from "./split-glass.ts";
import type { Surfaces } from "./split-glass.ts";
import { StoreGlassMaterial } from "./store-glass-material.ts";
import { StoreModelMaterial } from "./store-model-material.ts";

export type StoreModel = Surfaces & {
  shape: BufferGeometry;
  size: Vector3;
  material: StoreModelMaterial;
  glassMaterial: StoreGlassMaterial;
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
  const { shape, solidCorners } = joined(meshes);
  const bounds = boundsOf(shape);
  if (!fits(bounds, new Vector3(size.width, size.height, size.depth))) {
    throw new UndrawableError("This model can't be drawn: it doesn't have the size that the catalog says.");
  }
  map.anisotropy = SHARPNESS_AT_AN_ANGLE;
  return {
    shape,
    ...splitGlass(withoutShades(shape), solidCorners),
    size: bounds.getSize(new Vector3()),
    material: new StoreModelMaterial(map),
    glassMaterial: new StoreGlassMaterial(),
    map,
    picture,
  };
}

export function releaseFromCard({ shape, solid, glass, material, glassMaterial, map }: StoreModel): void {
  for (const part of [shape, solid, glass, material, glassMaterial]) {
    part?.dispose();
  }
  map.dispose();
}

function boundsOf(shape: BufferGeometry): Box3 {
  shape.computeBoundingBox();
  return shape.boundingBox ?? new Box3();
}

function joined(meshes: Mesh[]): { shape: BufferGeometry; solidCorners: number } {
  const solid = meshes.filter((mesh) => !isGlass(mesh)).map((mesh) => placedPart(mesh));
  const parts = [...solid, ...meshes.filter((mesh) => isGlass(mesh)).map((mesh) => placedPart(mesh))];
  const isIndexed = parts.every(({ index }) => index !== null);
  return {
    shape: mergeGeometries(isIndexed ? parts : parts.map((part) => (part.index ? part.toNonIndexed() : part))),
    solidCorners: solid.reduce((sum, part) => sum + cornersDrawn(part), 0),
  };
}

function isGlass({ material }: Mesh): boolean {
  return material instanceof Material && material.transparent;
}

function cornersDrawn(part: BufferGeometry): number {
  return part.index?.count ?? part.getAttribute("position").count;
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
