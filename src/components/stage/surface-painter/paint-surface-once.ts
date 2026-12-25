import type { PaintSurface } from "../surface-materials.ts";
import { picturesSchema } from "./messages.ts";
import { paintOnce } from "./paint-once.ts";

export const paintSurfaceOnce: PaintSurface = paintOnce(picturesSchema);
