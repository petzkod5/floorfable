import type { Shape } from "../dimensions/shape.ts";
import type { Category } from "../types.ts";
import { categoryBySlug, shapeOf } from "./describe.ts";
import { firstMatch, partsOf } from "./match-name.ts";
import { NOT_FURNITURE_TITLE, NOT_FURNITURE_TYPE, OUTDOOR, RULES } from "./rules.ts";

export type Classifiable = {
  title: string;
  productType?: string | null | undefined;
  breadcrumbs?: readonly string[] | undefined;
};

type Classification = Category | "not-furniture" | null;

const OUTDOORS = new Map([
  ["sofa", "outdoor-sofa"],
  ["loveseat", "outdoor-sofa"],
  ["sectional", "outdoor-sofa"],
  ["bench", "outdoor-sofa"],
  ["armchair", "outdoor-chair"],
  ["recliner", "outdoor-chair"],
  ["dining-chair", "outdoor-chair"],
  ["chaise-lounge", "outdoor-chair"],
  ["coffee-table", "outdoor-table"],
  ["side-table", "outdoor-table"],
  ["dining-table", "outdoor-table"],
  ["console-table", "outdoor-table"],
  ["table", "outdoor-table"],
]);

export function classify({ title, productType, breadcrumbs = [] }: Classifiable): Classification {
  const type = productType ?? "";
  if (NOT_FURNITURE_TITLE.test(partsOf(title)[0] ?? title) || NOT_FURNITURE_TYPE.test(type)) {
    return "not-furniture";
  }
  const said = [title, type, ...breadcrumbs];
  const slug = firstMatch([title, type, ...breadcrumbs.toReversed()], RULES) ?? chaiseIn(said);
  if (slug === null) {
    return null;
  }
  const outdoors = said.some((text) => OUTDOOR.test(text)) ? OUTDOORS.get(slug) : undefined;
  return categoryBySlug(outdoors ?? slug);
}

export function shapeNamed(named: Classifiable): Shape {
  const found = classify(named);
  return shapeOf(found === "not-furniture" ? null : (found?.slug ?? null));
}

function chaiseIn(texts: readonly string[]): string | null {
  return texts.some((text) => /\bchaises?\b/iu.test(text)) ? "chaise-lounge" : null;
}
