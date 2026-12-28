import type { DesignOrder } from "../../src/lib/design/design.ts";
import { NO_ANSWERS } from "../../src/lib/design/taste.ts";
import type { Taste } from "../../src/lib/design/taste.ts";
import { SAMPLE_FLOORS } from "../../src/lib/sample-house.ts";
import { CASES } from "./cases.ts";

type Floors = DesignOrder["floors"];

export const HOMES = new Map<string, Floors>([
  ["house", SAMPLE_FLOORS.map(({ name, storey, raw }) => ({ name, storey, plan: raw, arrangement: null }))],
  ["apartment", oneFloor("apartment")],
  ["studio", oneFloor("studio")],
]);

export const PROFILES = new Map<string, Taste>([
  [
    "family",
    {
      ...NO_ANSWERS,
      styles: { scandinavian: "like", industrial: "dislike" },
      colors: ["white", "green"],
      materials: ["light wood", "wool"],
      fullness: "balanced",
      household: ["young children"],
      budget: { amount: 6000, currency: "USD" },
      avoid: "glass tables",
    },
  ],
  [
    "loft",
    {
      ...NO_ANSWERS,
      styles: { industrial: "like", "mid-century": "like", coastal: "dislike" },
      colors: ["black", "brown"],
      materials: ["metal", "leather", "dark wood"],
      fullness: "full",
      budget: { amount: 15_000, currency: "USD" },
      notes: "We have friends over for dinner most weeks.",
    },
  ],
  [
    "calm",
    {
      ...NO_ANSWERS,
      styles: { japandi: "like" },
      colors: ["beige"],
      materials: ["light wood", "linen"],
      fullness: "sparse",
      household: ["wheelchair"],
      budget: { amount: 2500, currency: "USD" },
    },
  ],
]);

function oneFloor(name: string): Floors {
  const drawing = CASES.get(name);
  return drawing ? [{ name: "Main floor", storey: 0, plan: drawing.plan, arrangement: null }] : [];
}
