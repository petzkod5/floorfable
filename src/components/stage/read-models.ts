import { Mesh } from "three";
import type { BufferGeometry, Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { BUILT_TYPES, KIT_TYPES } from "../../lib/plan/furniture/catalog.ts";
import type { FurnitureType } from "../../lib/plan/furniture/catalog.ts";
import { simpleApplianceShape } from "./appliances/simple-appliances.ts";
import { layTexture } from "./lay-texture.ts";
import type { FurnitureModels } from "./product-shape.ts";

const FINISH_IN_FILE = "_finish";

export async function readModels(gltf: string): Promise<FurnitureModels> {
  const { scene } = await new GLTFLoader().parseAsync(gltf, "");
  const fromKit = KIT_TYPES.map((type): [FurnitureType, BufferGeometry] => {
    const mesh = scene.getObjectByName(type);
    if (!isMesh(mesh)) {
      throw new TypeError(`The furniture file has no ${type}.`);
    }
    return [type, shadeEachFace(nameFinish(mesh.geometry))];
  });
  const built = BUILT_TYPES.map((type): [FurnitureType, BufferGeometry] => [type, simpleApplianceShape(type)]);
  return new Map([...fromKit, ...built]);
}

function isMesh(object: Object3D | undefined): object is Mesh {
  return object instanceof Mesh;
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
