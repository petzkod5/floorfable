import { Box3, Group, MeshStandardMaterial, Vector3 } from "three";
import type { Mesh, Object3D } from "three";

import { readModelFiles } from "../../model-files/read-model-files.ts";
import type { ModelFiles } from "../../model-files/read-model-files.ts";
import { PaintableShape } from "./paintable-shape.ts";

type Turnable = { root: Group; turned: Group };
export type DraftModel = Turnable & { paintable: PaintableShape | null; dispose: () => void };

const QUARTER = Math.PI / 2;

export async function readDraftModel(files: ModelFiles): Promise<DraftModel> {
  const { scene, meshes, map, picture } = await readModelFiles(files);
  const material = new MeshStandardMaterial({ map, roughness: 0.9 });
  for (const mesh of meshes) {
    mesh.material = material;
  }
  const paintable = paintableIn(meshes, material);
  const turned = new Group().add(scene);
  return {
    root: new Group().add(turned),
    turned,
    paintable,
    dispose: () => {
      paintable?.dispose();
      for (const { geometry } of meshes) {
        geometry.dispose();
      }
      map.dispose();
      material.dispose();
      picture.close();
    },
  };
}

function paintableIn([only, ...others]: Mesh[], material: MeshStandardMaterial): PaintableShape | null {
  return only?.geometry.index && others.length === 0 ? new PaintableShape(only, material) : null;
}

export function turnModel({ root, turned }: Turnable, quarterTurns: number): void {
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
