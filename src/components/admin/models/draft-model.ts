import { Box3, Group, MeshStandardMaterial, Vector3 } from "three";
import type { Object3D } from "three";

import { readModelFiles } from "../../model-files/read-model-files.ts";
import type { ModelFiles } from "../../model-files/read-model-files.ts";

export type DraftModel = { root: Group; turned: Group; dispose: () => void };

const QUARTER = Math.PI / 2;

export async function readDraftModel(files: ModelFiles): Promise<DraftModel> {
  const { scene, meshes, map, picture } = await readModelFiles(files);
  const material = new MeshStandardMaterial({ map, roughness: 0.9 });
  for (const mesh of meshes) {
    mesh.material = material;
  }
  const turned = new Group().add(scene);
  return {
    root: new Group().add(turned),
    turned,
    dispose: () => {
      for (const { geometry } of meshes) {
        geometry.dispose();
      }
      map.dispose();
      material.dispose();
      picture.close();
    },
  };
}

export function turnModel({ root, turned }: DraftModel, quarterTurns: number): void {
  root.scale.set(1, 1, 1);
  turned.rotation.y = 0;
  const { x: width, z: depth } = new Box3().setFromObject(root, true).getSize(new Vector3());
  turned.rotation.y = quarterTurns * QUARTER;
  if (quarterTurns % 2 === 1 && width > 0 && depth > 0) {
    root.scale.set(width / depth, 1, depth / width);
  }
}

export function boxAround(object: Object3D): Box3 {
  return new Box3().setFromObject(object);
}
