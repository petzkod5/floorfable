import { z } from "zod";

export const SKY_DATA_URL = "/sky/sky.json";
export const SKY_COLUMNS = 256;
export const SKY_ROWS = 64;
export const SKY_CHANNELS = 4;
export const SKY_NUMBER_BYTES = 2;

export type SkyData = { scattering: Uint16Array<ArrayBuffer>; sunlight: Uint16Array<ArrayBuffer> };

const ROW_NUMBERS = SKY_COLUMNS * SKY_CHANNELS;

const skyFile = z.object({ scattering: packedNumbers(ROW_NUMBERS * SKY_ROWS), sunlight: packedNumbers(ROW_NUMBERS) });

export function readSkyData(file: unknown): SkyData {
  return skyFile.parse(file);
}

function packedNumbers(count: number): z.ZodType<Uint16Array<ArrayBuffer>> {
  return z
    .base64()
    .transform((packed) => Uint8Array.from(atob(packed), (letter) => letter.codePointAt(0) ?? 0))
    .refine((bytes) => bytes.length === count * SKY_NUMBER_BYTES, "The sky's data is incomplete.")
    .transform((bytes) => new Uint16Array(bytes.buffer));
}
