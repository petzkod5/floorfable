import { paintSurface, SURFACE_PIXELS } from "../../../lib/textures/paint-surface.ts";
import { surfaceNameSchema } from "./messages.ts";

globalThis.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
  const pictures = paintSurface(surfaceNameSchema.parse(data), SURFACE_PIXELS);
  globalThis.postMessage(pictures, { transfer: [pictures.color.buffer, pictures.normal.buffer] });
});
