import { z } from "zod";

import { MAX_FLOOR_NAME, MAX_FLOORS } from "../fable.ts";
import { hasNull } from "../has-null.ts";

export const TASTE_VERSION = 1;
export const MOST_NOTES = 500;
export const MOST_AVOIDED = 300;
export const CURRENCIES = ["USD", "EUR", "GBP", "CAD", "AUD"] as const;
export const STYLES = [
  "modern",
  "scandinavian",
  "japandi",
  "mid-century",
  "industrial",
  "traditional",
  "rustic",
  "coastal",
  "bohemian",
] as const;
export const COLORS = ["white", "beige", "brown", "black", "gray", "blue", "green", "yellow", "red", "pink"] as const;
export const MATERIALS = [
  "light wood",
  "dark wood",
  "metal",
  "glass",
  "leather",
  "linen",
  "velvet",
  "wool",
  "rattan",
  "stone",
] as const;
export const FULLNESS = ["sparse", "balanced", "full"] as const;
export const HOUSEHOLD = ["young children", "older children", "pets", "wheelchair", "limited mobility"] as const;
export const ROOM_USES = [
  "living",
  "dining",
  "bedroom",
  "guest room",
  "child's room",
  "nursery",
  "office",
  "playroom",
  "gym",
  "library",
  "storage",
  "leave as it is",
] as const;

const MOST_ROOMS = 400;
const LARGEST_BUDGET = 10_000_000;

function wordsSchema(most: number): z.ZodDefault<z.ZodString> {
  return z
    .string()
    .max(most, `Use ${most} characters or fewer.`)
    .refine((text) => !hasNull(text), "That text has a character in it that can't be saved. Type it again.")
    .default("");
}

const roomUseSchema = z.object({
  storey: z.int(),
  room: z.int().min(0),
  name: z
    .string()
    .max(MAX_FLOOR_NAME)
    .refine((name) => !hasNull(name)),
  use: z.enum(ROOM_USES),
});

export const budgetSchema = z.object({
  amount: z
    .number({ error: "Type the budget as a number." })
    .positive("The budget has to be above zero.")
    .max(LARGEST_BUDGET, "That budget is too large."),
  currency: z.enum(CURRENCIES),
});

export const tasteSchema = z.object({
  version: z.literal(TASTE_VERSION),
  styles: z.partialRecord(z.enum(STYLES), z.enum(["like", "dislike"])).default({}),
  colors: z.array(z.enum(COLORS)).refine(haveNoRepeats).default([]),
  materials: z.array(z.enum(MATERIALS)).refine(haveNoRepeats).default([]),
  fullness: z.enum(FULLNESS).nullable().default(null),
  household: z.array(z.enum(HOUSEHOLD)).refine(haveNoRepeats).default([]),
  rooms: z
    .array(roomUseSchema)
    .max(MOST_ROOMS * MAX_FLOORS)
    .default([]),
  budget: budgetSchema.nullable().default(null),
  avoid: wordsSchema(MOST_AVOIDED),
  notes: wordsSchema(MOST_NOTES),
});

export const tasteProfileSchema = z.object({ answers: tasteSchema, designedWith: tasteSchema.nullable() });

export type Taste = z.infer<typeof tasteSchema>;
export type TasteProfile = z.infer<typeof tasteProfileSchema>;
export type Budget = z.infer<typeof budgetSchema>;
export type RoomUse = Taste["rooms"][number];
export type Style = (typeof STYLES)[number];

export const NO_ANSWERS: Taste = tasteSchema.parse({ version: TASTE_VERSION });

export function isSameTaste(first: Taste, second: Taste): boolean {
  return JSON.stringify(inOrder(first)) === JSON.stringify(inOrder(second));
}

export function chosenUse({ rooms }: Taste, { storey, room, name }: Omit<RoomUse, "use">): RoomUse["use"] | null {
  return rooms.find((one) => one.storey === storey && one.room === room && one.name === name)?.use ?? null;
}

function inOrder(taste: Taste): unknown[] {
  const { styles, colors, materials, fullness, household, rooms, budget, avoid, notes } = taste;
  return [
    STYLES.map((style) => styles[style] ?? null),
    [COLORS.filter((color) => colors.includes(color)), MATERIALS.filter((material) => materials.includes(material))],
    HOUSEHOLD.filter((who) => household.includes(who)),
    rooms
      .map(({ storey, room, name, use }) => [storey, room, name, use].join(" "))
      .toSorted((one, other) => one.localeCompare(other)),
    [fullness, budget?.amount, budget?.currency, avoid.trim(), notes.trim()],
  ];
}

function haveNoRepeats(chosen: string[]): boolean {
  return new Set(chosen).size === chosen.length;
}
