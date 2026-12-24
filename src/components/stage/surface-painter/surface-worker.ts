import { SURFACE_NAMES } from "../../../lib/materials.ts";
import { paintSurface, SURFACE_PIXELS } from "../../../lib/textures/paint-surface.ts";

globalThis.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
  const name = SURFACE_NAMES.find((known) => known === data);
  if (!name) {
    throw new TypeError(`There is no surface called ${String(data)}.`);
  }
  const pictures = paintSurface(name, SURFACE_PIXELS);
  globalThis.postMessage(pictures, { transfer: [pictures.color.buffer, pictures.normal.buffer] });
});
