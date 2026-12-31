import { Box3, BufferGeometry, Mesh, SRGBColorSpace, Texture, Vector3 } from "three";
import type { Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { UndrawableError } from "./undrawable-error.ts";

export type ModelFiles = { shape: Blob; texture: Blob };
type Shape = { scene: Object3D; meshes: Mesh[] };
type Surface = { map: Texture; picture: ImageBitmap };

export async function readModelFiles({ shape, texture }: ModelFiles): Promise<Shape & Surface> {
  const read = await readShape(shape);
  return { ...read, ...(await readSurface(texture)) };
}

async function readShape(file: Blob): Promise<Shape> {
  try {
    const { scene } = await new GLTFLoader().parseAsync(await file.arrayBuffer(), "");
    const meshes = meshesIn(scene);
    const size = new Box3().setFromObject(scene).getSize(new Vector3()).length();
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

async function readSurface(file: Blob): Promise<Surface> {
  const picture = await readPicture(file);
  const map = new Texture(picture);
  map.colorSpace = SRGBColorSpace;
  map.flipY = false;
  map.needsUpdate = true;
  return { map, picture };
}

async function readPicture(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch (error) {
    throw new UndrawableError("This model can't be drawn: the picture of its surface is damaged.", { cause: error });
  }
}
