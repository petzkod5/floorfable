import { SURFACE_NAMES } from "../../../lib/materials.ts";
import { RELIEF_NAMES } from "../../../lib/reliefs.ts";
import { paintRelief } from "../../../lib/textures/paint-relief.ts";
import { paintSurface, SURFACE_PIXELS } from "../../../lib/textures/paint-surface.ts";

globalThis.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
  const relief = RELIEF_NAMES.find((known) => known === data);
  if (relief) {
    const pictures = paintRelief(relief, SURFACE_PIXELS);
    globalThis.postMessage(pictures, {
      transfer: [pictures.normal.buffer, pictures.roughness.picture.buffer],
    });
    return;
  }
  const name = SURFACE_NAMES.find((known) => known === data);
  if (!name) {
    throw new TypeError(`There is no surface called ${String(data)}.`);
  }
  const pictures = paintSurface(name, SURFACE_PIXELS);
  const { color, normal, roughness } = pictures;
  globalThis.postMessage(pictures, { transfer: [color.buffer, normal.buffer, roughness.picture.buffer] });
});
