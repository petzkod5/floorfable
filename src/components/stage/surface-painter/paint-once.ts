import type { SurfaceName } from "../../../lib/materials.ts";
import type { ReliefName } from "../../../lib/reliefs.ts";

type PictureName = SurfaceName | ReliefName;
type ReadPictures<Pictures> = { parse: (answer: unknown) => Pictures };

export function paintOnce<Pictures>(schema: ReadPictures<Pictures>): (name: PictureName) => Promise<Pictures> {
  const painted = new Map<PictureName, Promise<Pictures>>();

  async function paint(name: PictureName): Promise<Pictures> {
    return schema.parse(await paintInWorker(name));
  }

  return async (name) => {
    const known = painted.get(name);
    if (known) {
      return known;
    }
    const pictures = paint(name);
    painted.set(name, pictures);
    try {
      return await pictures;
    } catch (error) {
      painted.delete(name);
      throw error;
    }
  };
}

async function paintInWorker(name: PictureName): Promise<unknown> {
  const worker = new Worker(new URL("surface-worker.ts", import.meta.url), { type: "module" });
  const { promise, resolve, reject } = Promise.withResolvers<unknown>();
  worker.addEventListener("message", ({ data }: MessageEvent<unknown>) => resolve(data));
  worker.addEventListener("error", ({ message }) => reject(new Error(message)));
  worker.postMessage(name, { transfer: [] });
  try {
    return await promise;
  } finally {
    worker.terminate();
  }
}
