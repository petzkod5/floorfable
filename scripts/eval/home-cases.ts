import type { RoomKind } from "../../src/lib/plan/schema.ts";

export type Expected = {
  floors?: number;
  bedrooms?: number;
  area?: { from: number; to: number };
  kinds?: RoomKind[];
  narrowestDoor?: number;
};
export type Wish = { words: string; expected: Expected; later?: string };

export const WISHES = new Map<string, Wish>([
  [
    "family",
    {
      words: "A small house for four with an office.",
      expected: { kinds: ["office", "bedroom", "kitchen", "bathroom"] },
      later: "Make the kitchen bigger.",
    },
  ],
  [
    "studio",
    {
      words: "A studio flat of about 30 square metres for one person, all on one floor.",
      expected: { floors: 1, bedrooms: 0, area: { from: 26, to: 34 }, kinds: ["bathroom"] },
    },
  ],
  [
    "tall",
    {
      words: "A narrow town house on three floors for a couple with two children. Three bedrooms, please.",
      expected: { floors: 3, bedrooms: 3, kinds: ["living", "kitchen", "bathroom"] },
    },
  ],
  [
    "l-shaped",
    {
      words: "An L-shaped house on one floor, around a terrace, with two bedrooms.",
      expected: { floors: 1, bedrooms: 2, kinds: ["living", "kitchen", "bathroom", "outdoor"] },
      later: "Swap the bathroom and one of the bedrooms.",
    },
  ],
  [
    "wheelchair",
    {
      words: "A home for my mother, who uses a wheelchair, and for a carer who stays overnight. One floor.",
      expected: { floors: 1, bedrooms: 2, kinds: ["living", "kitchen", "bathroom"], narrowestDoor: 0.95 },
    },
  ],
  [
    "cellar",
    {
      words:
        "A house with a cellar and one floor above it. Two bedrooms upstairs from the cellar, and a hobby room in it.",
      expected: { floors: 2, bedrooms: 2, kinds: ["living", "kitchen", "bathroom"] },
    },
  ],
  [
    "large",
    {
      words:
        "A big family house of about 220 square metres on two floors, with five bedrooms, three bathrooms and a garage.",
      expected: { floors: 2, bedrooms: 5, area: { from: 190, to: 250 }, kinds: ["garage", "living", "kitchen"] },
      later: "Paint the walls of the living room green.",
    },
  ],
  [
    "shared",
    {
      words:
        "A flat for three students who share it: three bedrooms of the same size, one kitchen to eat in, no living room.",
      expected: { floors: 1, bedrooms: 3, kinds: ["kitchen", "bathroom"] },
    },
  ],
  [
    "cabin",
    {
      words: "A tiny cabin in the woods, 6 by 7 metres, with one bedroom and a covered porch.",
      expected: { floors: 1, bedrooms: 1, area: { from: 34, to: 60 }, kinds: ["bathroom", "outdoor"] },
    },
  ],
  [
    "feet",
    {
      words:
        "I'd like a 1,500 square foot home on two floors: two bedrooms and an office upstairs, open living downstairs.",
      expected: { floors: 2, bedrooms: 2, area: { from: 120, to: 160 }, kinds: ["office", "living", "bathroom"] },
      later: "Make the office a bit larger.",
    },
  ],
]);
