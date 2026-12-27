import { z } from "zod";

const MOST_KEPT = 100;
const KEY_START = "floorfable.last-view.1.";

let hasWarned = false;

const placeSchema = z.object({ storey: z.int(), x: z.number(), y: z.number(), z: z.number(), heading: z.number() });
const lastViewSchema = z.object({
  mode: z.enum(["plan", "model", "walk"]),
  storey: z.int().nullable(),
  place: placeSchema.nullable(),
});
const keptViewSchema = lastViewSchema.extend({ keptAt: z.number() });

export type LastView = z.infer<typeof lastViewSchema>;
type KeptView = z.infer<typeof keptViewSchema>;

export function keepLastView(fableId: string, view: LastView): void {
  const kept: KeptView = { ...view, keptAt: Date.now() };
  whereAllowed(() => {
    localStorage.setItem(keyOf(fableId), JSON.stringify(kept));
    forgetOldest();
  });
}

export function lastViewOf(fableId: string): LastView | null {
  return read(keyOf(fableId));
}

export function lastSeenAt(fableId: string): number {
  return read(keyOf(fableId))?.keptAt ?? 0;
}

export function forgetLastView(fableId: string): void {
  whereAllowed(() => localStorage.removeItem(keyOf(fableId)));
}

function keyOf(fableId: string): string {
  return `${KEY_START}${fableId}`;
}

function forgetOldest(): void {
  const keys = Object.keys(localStorage).filter((key) => key.startsWith(KEY_START));
  if (keys.length <= MOST_KEPT) {
    return;
  }
  const oldestFirst = keys
    .map((key) => ({ key, keptAt: read(key)?.keptAt ?? 0 }))
    .toSorted((first, second) => first.keptAt - second.keptAt);
  for (const { key } of oldestFirst.slice(0, -MOST_KEPT)) {
    localStorage.removeItem(key);
  }
}

function read(key: string): KeptView | null {
  try {
    return keptViewSchema.parse(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return null;
  }
}

function whereAllowed(change: () => void): void {
  try {
    change();
  } catch (error) {
    if (!hasWarned) {
      hasWarned = true;
      console.warn("The last view can't be kept in this browser, so Fables open from above.", error);
    }
  }
}
