import { z } from "zod";

import { publicUrl } from "./public-url.ts";

export const DENOISER_URL = publicUrl("/denoiser/weights.json");

const denoiserFile = z.object({ weights: z.base64() });

export function readDenoiserWeights(file: unknown): Uint8Array<ArrayBuffer> {
  const { weights } = denoiserFile.parse(file);
  return Uint8Array.from(atob(weights), (letter) => letter.codePointAt(0) ?? 0);
}
