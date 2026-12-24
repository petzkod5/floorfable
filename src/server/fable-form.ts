import sharp from "sharp";
import { z } from "zod";

import { arrangementSchema } from "../lib/arrangement.ts";
import { fableHouseSchema, fableSettingsSchema, fableTitleSchema, MAX_FLOORS } from "../lib/fable.ts";
import { itemAt } from "../lib/item-at.ts";
import { rawPlanSchema } from "../lib/plan/schema.ts";
import { MAX_ARRANGEMENT_LENGTH, MAX_PLAN_LENGTH } from "./fables.ts";
import type { NewFable, StoredPicture } from "./fables.ts";
import { fail, parseJson, readUpload } from "./requests.ts";

const MAX_PIXELS = 100_000_000;
const MOST_FULL_PICTURES = 3;
const MAX_FLOOR_LENGTH = MAX_PLAN_LENGTH + MAX_ARRANGEMENT_LENGTH;
const NOT_SAVED = "That Fable couldn't be saved.";
const NOT_A_PICTURE = "That file couldn't be opened. Use a JPG, PNG, WebP or GIF picture.";
const PICTURE_TYPES = new Map<string, string>([
  ["jpeg", "image/jpeg"],
  ["png", "image/png"],
  ["webp", "image/webp"],
  ["gif", "image/gif"],
]);

const jsonSchema = z.string().max(MAX_PLAN_LENGTH).transform(parseJson);
const arrangementJsonSchema = z.string().max(MAX_ARRANGEMENT_LENGTH).transform(parseJson);
const houseJsonSchema = z
  .string()
  .max(MAX_FLOOR_LENGTH * MAX_FLOORS)
  .transform(parseJson);
const sizeSchema = z.coerce.number().int().min(1).max(100_000);
const fieldsSchema = z.object({
  title: fableTitleSchema,
  plan: jsonSchema.pipe(rawPlanSchema),
  arrangement: arrangementJsonSchema.pipe(arrangementSchema.nullable()).default(null),
  house: houseJsonSchema.pipe(fableHouseSchema.nullable()).default(null),
  settings: jsonSchema.pipe(fableSettingsSchema),
  width: sizeSchema,
  height: sizeSchema,
});

export async function readFable(request: Request): Promise<NewFable | Response> {
  const upload = await readUpload(request, "picture", {
    extraBytes: MAX_FLOOR_LENGTH * MAX_FLOORS,
    pictures: MOST_FULL_PICTURES,
  });
  if (upload instanceof Response) {
    return upload;
  }
  const fields = fieldsSchema.safeParse(Object.fromEntries(upload.form));
  if (!fields.success) {
    return fail(400, fields.error.issues[0]?.message ?? NOT_SAVED);
  }
  if (upload.files.length !== 1 + (fields.data.house?.otherFloors.length ?? 0)) {
    return fail(400, "Every floor needs its picture.");
  }
  const pictures = await Promise.all(upload.files.map(async (file) => readPicture(file)));
  const readable = pictures.filter((picture) => picture !== null);
  if (readable.length < pictures.length) {
    return fail(415, NOT_A_PICTURE);
  }
  return { ...fields.data, ...itemAt(readable, 0), floorPictures: readable.slice(1) };
}

async function readPicture(file: File): Promise<StoredPicture | null> {
  const picture = new Uint8Array(await file.arrayBuffer());
  try {
    const { format } = await sharp(picture, { limitInputPixels: MAX_PIXELS }).metadata();
    const pictureType = PICTURE_TYPES.get(format);
    return pictureType === undefined ? null : { picture, pictureType };
  } catch {
    return null;
  }
}
