import { z } from "zod";

import { arrangementSchema } from "./arrangement.ts";
import { storeySchema } from "./floors.ts";
import { hasNull } from "./has-null.ts";
import { roofPlanSchema } from "./house/roof-plan.ts";
import { idSchema } from "./id.ts";
import { pictureSchema } from "./picture.ts";
import { flooringSchema } from "./plan/flooring/flooring.ts";
import { coatsSchema } from "./plan/paint/coats.ts";
import { savedPlanSchema } from "./plan/saved-plan.ts";
import { UNITS } from "./plan/units.ts";

export const OWNER_HEADER = "x-fable-owner";

export const MAX_TITLE = 80;

export const MAX_FABLES = 50;

export const MAX_FLOORS = 8;

export const MAX_PLAN_LENGTH = 300_000;

export const MAX_FLOOR_NAME = 200;

export const NO_ROOM = `You have ${MAX_FABLES} Fables, which is the most there's room for. Delete one first.`;

export const FLOOR_LIMIT = `A Fable has room for ${MAX_FLOORS} floors.`;

const UNREADABLE_NAME = "A name has a character in it that can't be saved. Type it again.";

const OLD_PAGE = "This page is from an older version of Floorfable. Reload it to go on.";

export const sunSettingsSchema = z.object({
  place: z.object({
    name: z.string().max(100),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    zone: z.string().max(64).refine(isTimeZone),
  }),
  date: z
    .string()
    .regex(/^(?:19[5-9]\d|20[0-4]\d|2050)-\d\d-\d\d$/u)
    .refine((date) => !Number.isNaN(Date.parse(`${date}T12:00:00Z`))),
  minutes: z.number().min(0).max(1440),
  facing: z.number().min(0).max(360),
});

export const fableSettingsSchema = z.object({
  units: z.enum(UNITS),
  sun: z.object({ on: z.boolean(), settings: sunSettingsSchema.nullable() }),
  paint: coatsSchema.default([]),
  flooring: flooringSchema.default([]),
});

export const fableTitleSchema = z
  .string({ error: "Give the Fable a name." })
  .trim()
  .min(1, "Give the Fable a name.")
  .max(MAX_TITLE, `Use a name of ${MAX_TITLE} characters or fewer.`)
  .refine((title) => !hasNull(title), UNREADABLE_NAME);

const pickedIdSchema = z.uuid({ error: OLD_PAGE }).toLowerCase();
const revisionSchema = z.int({ error: OLD_PAGE }).min(1);

export const takenFloorSchema = z.object({
  reading: idSchema,
  position: z
    .int()
    .min(0)
    .max(MAX_FLOORS - 1),
});
const takenFloorsSchema = z.array(takenFloorSchema).max(MAX_FLOORS).default([]);

const floorChangesSchema = z.object({
  storey: z.int(),
  plan: savedPlanSchema.optional(),
  arrangement: arrangementSchema.nullable().optional(),
});

const fableChangesSchema = z
  .object({
    title: fableTitleSchema,
    settings: fableSettingsSchema,
    roof: roofPlanSchema.nullable(),
    floors: z.array(floorChangesSchema).min(1).max(MAX_FLOORS),
  })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "There was nothing to change.");

export const changedFableSchema = z.object({
  revision: revisionSchema,
  saveId: pickedIdSchema,
  taken: takenFloorsSchema,
  changes: fableChangesSchema,
});

export const floorLabelSchema = z.object({
  name: z
    .string()
    .max(MAX_FLOOR_NAME)
    .refine((name) => !hasNull(name), UNREADABLE_NAME),
  storey: storeySchema,
});

const sideSchema = z.int().min(1).max(100_000);
export const drawnFloorSchema = z.object({
  plan: savedPlanSchema,
  arrangement: arrangementSchema.nullable(),
  picture: pictureSchema,
  width: sideSchema,
  height: sideSchema,
});

const fableHouseSchema = floorLabelSchema.extend({
  roof: roofPlanSchema.nullable(),
  otherFloors: z.array(floorLabelSchema.extend(drawnFloorSchema.shape)).max(MAX_FLOORS - 1, FLOOR_LIMIT),
});

const wholeFableSchema = z.object(
  {
    title: fableTitleSchema,
    ...drawnFloorSchema.shape,
    house: fableHouseSchema.nullable(),
    settings: fableSettingsSchema,
    saveId: pickedIdSchema,
    taken: takenFloorsSchema,
  },
  { error: OLD_PAGE },
);
export const newFableSchema = wholeFableSchema.extend({
  id: pickedIdSchema,
  copyOf: pickedIdSchema.nullable().default(null),
});
export const replacedFableSchema = wholeFableSchema.extend({ revision: revisionSchema });

const fableSummarySchema = z.object({ id: z.string(), title: z.string(), updatedAt: z.number() });

export const fableSchema = fableSummarySchema.extend({
  revision: revisionSchema,
  ...drawnFloorSchema.shape,
  house: fableHouseSchema.nullable(),
  settings: fableSettingsSchema,
});

export const fableListReplySchema = z.object({ fables: z.array(fableSummarySchema) });
export const savedFableReplySchema = z.object({ id: z.string(), revision: revisionSchema });

export type FableSettings = z.infer<typeof fableSettingsSchema>;
export type FableChanges = z.infer<typeof fableChangesSchema>;
export type FloorChanges = z.infer<typeof floorChangesSchema>;
export type ChangedFable = z.infer<typeof changedFableSchema>;
export type WholeFable = Omit<z.infer<typeof wholeFableSchema>, "saveId" | "taken">;
export type TakenFloor = z.infer<typeof takenFloorSchema>;
export type NewFable = z.infer<typeof newFableSchema>;
export type ReplacedFable = z.infer<typeof replacedFableSchema>;
export type FableHouse = z.infer<typeof fableHouseSchema>;
export type FableSummary = z.infer<typeof fableSummarySchema>;
export type Fable = z.infer<typeof fableSchema>;

function isTimeZone(zone: string): boolean {
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: zone }).resolvedOptions().timeZone !== "";
  } catch {
    return false;
  }
}
