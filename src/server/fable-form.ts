import { z } from "zod";

import { arrangementSchema } from "../lib/arrangement.ts";
import {
  changedFableSchema,
  fableHouseSchema,
  fableSettingsSchema,
  fableTitleSchema,
  MAX_FLOORS,
} from "../lib/fable.ts";
import type { ChangedFable } from "../lib/fable.ts";
import { rawPlanSchema } from "../lib/plan/schema.ts";
import { openPicture } from "./open-picture.ts";
import { fail, parseJson, readJson, readUpload, TOO_MUCH } from "./requests.ts";
import type { NewFable, StoredPicture } from "./save-fable.ts";

type Fields = z.infer<typeof fieldsSchema>;
type Form<Stamp> = { stamp: Stamp; fields: Fields; files: File[] };
type FableForm<Stamp> = { stamp: Stamp; fable: NewFable };

const MAX_PLAN_LENGTH = 300_000;
const MAX_SETTINGS_LENGTH = 1_000_000;
const MAX_ARRANGEMENT_LENGTH = 1_000_000;
const MAX_FLOOR_LENGTH = MAX_PLAN_LENGTH + MAX_ARRANGEMENT_LENGTH;
const MOST_FULL_PICTURES = 3;
const MAX_MEGAPIXELS = 100;
const NOT_SAVED = "That Fable couldn't be saved.";
const NOT_A_PICTURE = "That file couldn't be opened. Use a JPG, PNG, WebP or GIF picture.";

const planJsonSchema = z.string().max(MAX_PLAN_LENGTH).transform(parseJson);
const settingsJsonSchema = z.string().max(MAX_SETTINGS_LENGTH).transform(parseJson);
const arrangementJsonSchema = z.string().max(MAX_ARRANGEMENT_LENGTH).transform(parseJson);
const houseJsonSchema = z
  .string()
  .max(MAX_FLOOR_LENGTH * MAX_FLOORS)
  .transform(parseJson);
const sizeSchema = z.coerce.number().int().min(1).max(100_000);
const fieldsSchema = z.object({
  title: fableTitleSchema,
  plan: planJsonSchema.pipe(rawPlanSchema),
  arrangement: arrangementJsonSchema.pipe(arrangementSchema.nullable()).default(null),
  house: houseJsonSchema.pipe(fableHouseSchema.nullable()).default(null),
  settings: settingsJsonSchema.pipe(fableSettingsSchema),
  width: sizeSchema,
  height: sizeSchema,
});

export async function readChanges(request: Request): Promise<ChangedFable | Response> {
  const changed = await readJson(request, changedFableSchema, MAX_FLOOR_LENGTH * MAX_FLOORS);
  if (changed instanceof Response) {
    return changed;
  }
  const plans = (changed.changes.floors ?? []).flatMap(({ plan }) => plan ?? []);
  return plans.some((plan) => JSON.stringify(plan).length > MAX_PLAN_LENGTH) ? fail(413, TOO_MUCH) : changed;
}

export async function readFable<Stamp>(
  request: Request,
  stampSchema: z.ZodType<Stamp>,
): Promise<FableForm<Stamp> | Response> {
  const form = await readForm(request, stampSchema);
  if (form instanceof Response) {
    return form;
  }
  const { stamp, fields, files } = form;
  if (files.length !== 1 + (fields.house?.otherFloors.length ?? 0)) {
    return fail(400, "Every floor needs its picture.");
  }
  const pictures = await readPictures(files);
  return pictures ? { stamp, fable: { ...fields, pictures } } : fail(415, NOT_A_PICTURE);
}

async function readForm<Stamp>(request: Request, stampSchema: z.ZodType<Stamp>): Promise<Form<Stamp> | Response> {
  const upload = await readUpload(request, "picture", {
    extraBytes: MAX_FLOOR_LENGTH * MAX_FLOORS,
    pictures: MOST_FULL_PICTURES,
  });
  if (upload instanceof Response) {
    return upload;
  }
  const entries = Object.fromEntries(upload.form);
  const stamp = stampSchema.safeParse(entries);
  if (!stamp.success) {
    return failFor(stamp.error);
  }
  const fields = fieldsSchema.safeParse(entries);
  return fields.success ? { stamp: stamp.data, fields: fields.data, files: upload.files } : failFor(fields.error);
}

function failFor({ issues }: z.ZodError): Response {
  return fail(400, issues[0]?.message ?? NOT_SAVED);
}

async function readPictures(files: File[]): Promise<StoredPicture[] | null> {
  const pictures = await Promise.all(files.map(async (file) => readPicture(file)));
  const readable = pictures.filter((picture) => picture !== null);
  return readable.length === files.length ? readable : null;
}

async function readPicture(file: File): Promise<StoredPicture | null> {
  const picture = new Uint8Array(await file.arrayBuffer());
  try {
    const { pictureType } = await openPicture(picture, MAX_MEGAPIXELS);
    return { picture, pictureType };
  } catch {
    return null;
  }
}
