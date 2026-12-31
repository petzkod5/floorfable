import { isRoundTable } from "../dimensions/round-table.ts";
import type { Shape } from "../dimensions/shape.ts";
import type { Category, Group } from "../types.ts";
import { CATEGORIES } from "./categories.ts";
import { partsOf } from "./match-name.ts";

export const GROUP_LABELS: Readonly<Record<Group, string>> = {
  seating: "Seating",
  tables: "Tables & desks",
  beds: "Beds",
  storage: "Storage",
  "kitchen-bath": "Kitchen, bath & laundry",
  outdoor: "Outdoor",
  decor: "Rugs, lighting & mirrors",
};

export const GROUPS: readonly Group[] = ["seating", "tables", "beds", "storage", "kitchen-bath", "outdoor", "decor"];

const BASE_TITLE = /\bbase(?: (?:cabinet|unit)|s?$)/iu;

const BY_SLUG = new Map(CATEGORIES.map((category) => [category.slug, category]));

const SHAPES = new Map<string | null, Shape>([
  ["bed", { lengthwise: true }],
  ["mattress", { lengthwise: true }],
  ["chaise-lounge", { lengthwise: true }],
  ["rug", { minHeightCm: 0.2 }],
  ["mirror", { minDepthCm: 0.5 }],
  ["coffee-table", { table: "any" }],
  ["side-table", { table: "any" }],
  ["dining-table", { table: "any" }],
  ["outdoor-table", { table: "any" }],
  ["table", { table: "any" }],
]);

export function categoryBySlug(slug: string): Category | null {
  return BY_SLUG.get(slug) ?? null;
}

export function searchTermsFor({ slug, label, synonyms }: Category): string {
  return [slug.replaceAll("-", " "), label, ...synonyms].join(" ");
}

export function shapeOf(slug: string | null, title = ""): Shape {
  const [name = ""] = partsOf(title);
  const usual = SHAPES.get(slug) ?? {};
  const round: Shape = isRoundTable(title, usual) ? { table: "round" } : {};
  return { ...usual, ...round, isBase: BASE_TITLE.test(name.trim()) };
}
