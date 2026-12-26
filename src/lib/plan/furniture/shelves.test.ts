import { describe, expect, it } from "vitest";

import type { FurnitureType } from "./catalog.ts";
import { findFurniture } from "./shelves.ts";

const MANY: Record<FurnitureType, string> = {
  sofa: "sofas",
  armchair: "armchairs",
  "coffee-table": "coffee tables",
  television: "televisions",
  bookcase: "bookcases",
  "floor-lamp": "floor lamps",
  plant: "plants",
  "table-for-six": "tables for six",
  "table-for-four": "tables for four",
  "table-for-two": "tables for two",
  sideboard: "sideboards",
  fridge: "fridges",
  counter: "counters",
  drawers: "drawer",
  sink: "sinks",
  stove: "stoves",
  "double-bed": "double beds",
  "single-bed": "single beds",
  nightstand: "nightstands",
  wardrobe: "wardrobes",
  bathtub: "bathtubs",
  shower: "showers",
  toilet: "toilets",
  washbasin: "washbasins",
  washer: "washers",
  dryer: "dryers",
  desk: "desks",
};
const OTHER_NAMES = {
  bed: "beds",
  lamp: "lamps",
  tv: "tvs",
  shelf: "shelves",
  couch: "couches",
  cupboard: "cupboards",
};

describe("searching for furniture", () => {
  it("finds the same pieces for one and for many", () => {
    const types = Object.entries(MANY).map(([type, many]) => [type.replaceAll("-", " "), many] as const);
    const names = [...types, ...Object.entries(OTHER_NAMES)];
    const unknown = names.filter(([one]) => findFurniture(one).length === 0);
    const failed = names.filter(([one, many]) => findFurniture(one).join(" ") !== findFurniture(many).join(" "));

    expect(unknown).toStrictEqual([]);
    expect(failed).toStrictEqual([]);
    expect([findFurniture("basin"), findFurniture("tubs")]).toStrictEqual([["washbasin"], ["bathtub"]]);
    expect(findFurniture("zebras")).toStrictEqual([]);
  });
});
