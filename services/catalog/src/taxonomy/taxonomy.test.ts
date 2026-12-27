import { expect, it } from "vitest";

import { savedListing } from "../../test/support/saved-stores.ts";
import { inTurn } from "../in-turn.ts";
import { classify } from "./classify.ts";
import { mountingOf } from "./mounting.ts";

type Name = [title: string, productType?: string, breadcrumbs?: string[]];

function slug(...[title, productType, breadcrumbs]: Name): string | null {
  const found = classify({ title, productType, breadcrumbs });
  return found === null || found === "not-furniture" ? found : found.slug;
}

it("names the main kinds of furniture", () => {
  expect(slug("Thatcher Sofa in Natural Latex", "Sofa")).toBe("sofa");
  expect(slug("Harper Leather Couch")).toBe("sofa");
  expect(slug("Corner Sectional Sofa")).toBe("sectional");
  expect(slug("Nolan Armchair")).toBe("armchair");
  expect(slug("Mid-Century Walnut Coffee Table")).toBe("coffee-table");
  expect(slug("Marble Side Table")).toBe("side-table");
  expect(slug("Oak Dining Table")).toBe("dining-table");
  expect(slug("Standing Desk")).toBe("desk");
  expect(slug("Atten 4 Drawer Dresser | White Oak | Matte Brass Knobs", "Clearance")).toBe("dresser");
  expect(slug("Walnut Bookshelf")).toBe("bookcase");
  expect(slug("Cane Sideboard")).toBe("cabinet");
  expect(slug("Wool Area Rug 8x10")).toBe("rug");
});

it("lets the last noun decide, so compound names land where people expect", () => {
  expect(slug("Sofa Table")).toBe("console-table");
  expect(slug("Table Lamp")).toBe("lamp");
  expect(slug("Desk Lamp")).toBe("lamp");
  expect(slug("Desk Chair")).toBe("office-chair");
  expect(slug("Dining Chair")).toBe("dining-chair");
  expect(slug("Bar Stool")).toBe("stool");
  expect(slug("Storage Ottoman")).toBe("ottoman");
  expect(slug("Sofa Bed")).toBe("sofa");
  expect(slug("Bedside Table")).toBe("nightstand");
  expect(slug("TV Stand")).toBe("tv-stand");
  expect(slug("Media Console")).toBe("tv-stand");
});

it("looks only at the main part of a name, not the extras that come with it", () => {
  expect(slug("Kova Pillow Modular 2-Piece Sofa + Ottoman")).toBe("sofa");
  expect(slug("Dining Table with Bench")).toBe("dining-table");
  expect(slug("Coffee Table with Storage Ottoman")).toBe("coffee-table");
  expect(slug("Walnut Bed Frame with Headboard")).toBe("bed");
});

it("falls back on the store's product type, then its category trail", () => {
  expect(slug("Form Left Arm Chaise_LTP", "Sectionals")).toBe("sectional");
  expect(slug("The Kaya", "Accent Chair")).toBe("armchair");
  expect(slug("Pax", "Bench")).toBe("bench");
  expect(slug("Shelving & Storage unit X", "Shelving & Storage")).toBe("bookcase");
  expect(slug("The Aria", undefined, ["Home", "Sofas", "The Aria"])).toBe("sofa");
  expect(slug("The Aria", "", ["Home", "Furniture", "Dressers"])).toBe("dresser");
  expect(slug("The Aria", "", ["Home & Garden", "Sofas"])).toBe("sofa");
  expect(slug("The Aria", "", ["Garden", "Sofas"])).toBe("outdoor-sofa");
});

it("throws out what isn't furniture", () => {
  expect(slug("Hudsonia Carbon", "Fabric Sample")).toBe("not-furniture");
  expect(slug("Hudsonia Carbon", "Fabric Yard")).toBe("not-furniture");
  expect(slug("Serviceability - Sofa", "Serviceability")).toBe("not-furniture");
  expect(slug("Sofa Leg Kit")).toBe("not-furniture");
  expect(slug("Sofa Cover in Linen")).toBe("not-furniture");
  expect(slug("Bed Sheets Set")).toBe("not-furniture");
  expect(slug("Mattress Topper")).toBe("not-furniture");
  expect(slug("Bed Add-On: Underbed Storage")).toBe("not-furniture");
  expect(slug("Replacement Table Legs")).toBe("not-furniture");
  expect(slug("Recycling Fee")).toBe("not-furniture");
  expect(slug("Free Fabric Swatch")).toBe("not-furniture");
  expect(slug("Gift Card")).toBe("not-furniture");
  expect(slug("The Lumbar Pillow in Cactus Leather")).toBeNull();
});

function mounting(...[title, productType, breadcrumbs]: Name): string {
  return mountingOf(slug(title, productType, breadcrumbs), { title, productType, breadcrumbs });
}

it("tells what stands on the floor from what hangs or stands on something else", async () => {
  const saved = await inTurn(["medley", "floyd", "albany-park", "maiden-home", "burrow"], savedListing);
  expect(saved.flat().filter((product) => product.mounting !== "floor")).toEqual([]);
  expect(saved.flat()).toHaveLength(12);
  expect(["Arc Floor Lamp", "Leaning Floor Mirror", "Floating Platform Bed"].map((title) => mounting(title))).toEqual([
    "floor",
    "floor",
    "floor",
  ]);
  expect(["Brass Table Lamp", "Tabletop Mirror"].map((title) => mounting(title))).toEqual(["tabletop", "tabletop"]);
  expect(mounting("Wall-Mounted Swing Arm Lamp")).toBe("wall");
  expect(mounting("Halo", "Wall Sconce")).toBe("wall");
  expect(mounting("Round Wall Mirror")).toBe("wall");
  expect(mounting("Floating Oak Shelf")).toBe("wall");
  expect(mounting("Globe Pendant")).toBe("ceiling");
  expect(mounting("Flush-Mount Ceiling Lighting")).toBe("ceiling");
  expect(mounting("Arch Mirror")).toBe("unknown");
  expect(mounting("Nora Lamp")).toBe("unknown");
});

it("keeps furniture whose extras sound like accessories", () => {
  expect(slug("Sofa with Removable Cover")).toBe("sofa");
  expect(slug("Oak Shelf with Brass Hardware")).toBe("bookcase");
  expect(slug("Cushion for Sofa")).toBeNull();
});
