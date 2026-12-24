import { z } from "zod";

import { SURFACE_NAMES } from "../../../lib/materials.ts";

const share = z.number().positive();
const bytes = z.instanceof(Uint8Array<ArrayBuffer>);

export const surfaceNameSchema = z.enum(SURFACE_NAMES);
export const picturesSchema = z.object({
  pixels: z.int().positive(),
  color: bytes,
  normal: bytes,
  average: z.tuple([share, share, share]),
});
