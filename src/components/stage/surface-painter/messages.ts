import { z } from "zod";

const share = z.number().positive();
const bytes = z.instanceof(Uint8Array<ArrayBuffer>);

export const reliefSchema = z.object({
  pixels: z.int().positive(),
  normal: bytes,
  roughness: z.object({ pixels: z.int().positive(), picture: bytes, average: share }),
});

export const picturesSchema = reliefSchema.extend({
  color: bytes,
  average: z.tuple([share, share, share]),
});
