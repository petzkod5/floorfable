import { z } from "zod";

const share = z.number().positive();
const bytes = z.instanceof(Uint8Array<ArrayBuffer>);

export const picturesSchema = z.object({
  pixels: z.int().positive(),
  color: bytes,
  normal: bytes,
  average: z.tuple([share, share, share]),
  roughness: z.object({ pixels: z.int().positive(), picture: bytes, average: share }),
});
