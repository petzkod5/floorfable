import { expect, it } from "vitest";

import type { ProductForSizing } from "../ingest/types.ts";
import { sizesFromPage } from "./sizes-from-page.ts";

function sectionFor(restrictions: string, text: string): string {
  return `<div v-scope="{ restrictions: [ ${restrictions} ] }"><div class="dimensions">${text}</div></div>`;
}

const PAGE = [
  sectionFor("'Twin', '', '', ''", 'Overall: 45" W x 86" L x 7.5" H'),
  sectionFor("'King + Fixed Headboard, King + Adjustable Headboard', '', '', ''", 'Overall 89" W x 86" L x 31.5" H'),
  sectionFor("'', 'King', '', ''", 'Overall 89" W x 86" L x 7.5" H'),
  sectionFor("'', '', '', 'tall'", 'Overall 67" W x 86" L x 14.5" H'),
].join("");

function widthsOf(title: string, options: readonly string[]): (number | null)[] {
  const variants = options.map((name) => ({ id: name, externalId: name, sku: null, title: name }));
  const bed: ProductForSizing = { id: "a", url: "", title, description: null, category: "bed", variants };
  return sizesFromPage(bed, PAGE, { defaultUnit: "in" }, null).sizes.map(({ dimensions }) => dimensions.widthCm);
}

it("gives an option the size of the section that the page shows for it, unless an earlier choice is left open", () => {
  const options = ["Twin / Oak", "King + Adjustable Headboard / Oak", "Lift Off / King", "Queen / Oak"];
  expect(widthsOf("Bed", options)).toEqual([114.3, 226.1, null, null]);
});

it("doesn't take the frame's size for a bed that comes with its mattress", () => {
  expect(widthsOf("Bed (w/ Mattress)", ["Twin / Oak"])).toEqual([null]);
});
