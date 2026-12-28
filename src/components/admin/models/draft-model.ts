import { Box3, BufferGeometry, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, Texture, Vector3 } from "three";
import type { Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { UndrawableError } from "./undrawable-error.ts";

export type DraftModel = { root: Group; turned: Group; dispose: () => void };
type DraftFiles = { shape: Blob; texture: Blob };
type Shape = { scene: Object3D; meshes: Mesh[] };

const QUARTER = Math.PI / 2;

export async function readDraftModel({ shape, texture }: DraftFiles): Promise<DraftModel> {
  const { scene, meshes } = await readShape(shape);
  const picture = await readPicture(texture);
  const map = new Texture(picture);
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  map.needsUpdate = true;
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

async function readShape(file: Blob): Promise<Shape> {
  try {
    const { scene } = await new GLTFLoader().parseAsync(await file.arrayBuffer(), "");
    const meshes = meshesIn(scene);
    const size = boxAround(scene).getSize(new Vector3()).length();
    if (meshes.length === 0 || !Number.isFinite(size) || size === 0) {
      throw new RangeError("There is nothing to see in this shape.");
    }
    return { scene, meshes };
  } catch (error) {
    throw new UndrawableError("This model can't be drawn: the file of its shape is damaged or empty.", {
      cause: error,
    });
  }
}

function meshesIn(scene: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  scene.traverse((object) => {
    if (isMesh(object)) {
      if (!object.geometry.hasAttribute("normal")) {
        object.geometry.computeVertexNormals();
      }
      meshes.push(object);
    }
  });
  return meshes;
}

function isMesh(object: Object3D): object is Mesh {
  return object instanceof Mesh && object.geometry instanceof BufferGeometry;
}

async function readPicture(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch (error) {
    throw new UndrawableError("This model can't be drawn: the picture of its surface is damaged.", { cause: error });
  }
}
