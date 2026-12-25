import { z } from "zod";

export const DENOISER_URL = "/denoiser/weights.json";

const denoiserFile = z.object({ weights: z.base64() });

export function readDenoiserWeights(file: unknown): Uint8Array<ArrayBuffer> {
  const { weights } = denoiserFile.parse(file);
  return Uint8Array.from(atob(weights), (letter) => letter.codePointAt(0) ?? 0);
}
