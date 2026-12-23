import type { SurfaceName } from "../../../lib/materials.ts";
import type { SurfacePictures } from "../../../lib/textures/paint-surface.ts";
import { picturesSchema } from "./messages.ts";

const painted = new Map<SurfaceName, Promise<SurfacePictures>>();

export async function paintSurfaceOnce(name: SurfaceName): Promise<SurfacePictures> {
  const known = painted.get(name);
  if (known) {
    return known;
  }
  const pictures = paintInWorker(name);
  painted.set(name, pictures);
  try {
    return await pictures;
  } catch (error) {
    painted.delete(name);
    throw error;
  }
}

async function paintInWorker(name: SurfaceName): Promise<SurfacePictures> {
  const worker = new Worker(new URL("surface-worker.ts", import.meta.url), { type: "module" });
  const { promise, resolve, reject } = Promise.withResolvers<unknown>();
  worker.addEventListener("message", ({ data }: MessageEvent<unknown>) => resolve(data));
  worker.addEventListener("error", ({ message }) => reject(new Error(message)));
  worker.postMessage(name, { transfer: [] });
  try {
    return picturesSchema.parse(await promise);
  } finally {
    worker.terminate();
  }
}
