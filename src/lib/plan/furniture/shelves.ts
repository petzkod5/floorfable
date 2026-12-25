import { itemAt } from "../../item-at.ts";
import type { RoomKind } from "../schema.ts";
import { FURNITURE_TYPES } from "./catalog.ts";
import type { FurnitureType } from "./catalog.ts";
import { nameOfType } from "./describe-arranging.ts";

export type Shelf = { name: string; types: FurnitureType[] };
type RoomShelf = Shelf & { kinds: RoomKind[] };

export const ROOM_SHELVES: RoomShelf[] = [
  {
    name: "Living room",
    kinds: ["living", "other"],
    types: ["sofa", "armchair", "coffee-table", "television", "bookcase", "floor-lamp", "plant", "sideboard"],
  },
  {
    name: "Dining room",
    kinds: ["dining"],
    types: ["table-for-six", "table-for-four", "table-for-two", "sideboard", "floor-lamp", "plant"],
  },
  {
    name: "Kitchen",
    kinds: ["kitchen"],
    types: ["counter", "drawers", "sink", "stove", "fridge", "table-for-four", "table-for-two"],
  },
  {
    name: "Bedroom",
    kinds: ["bedroom"],
    types: ["double-bed", "single-bed", "nightstand", "wardrobe", "desk", "armchair", "floor-lamp", "plant"],
  },
  { name: "Bathroom", kinds: ["bathroom"], types: ["bathtub", "shower", "toilet", "washbasin"] },
  { name: "Laundry", kinds: ["laundry"], types: ["washer", "dryer", "counter", "sink"] },
  { name: "Office", kinds: ["office"], types: ["desk", "bookcase", "armchair", "floor-lamp", "plant"] },
  {
    name: "Hall",
    kinds: ["hallway", "closet"],
    types: ["wardrobe", "sideboard", "bookcase", "floor-lamp", "plant"],
  },
  { name: "Garage", kinds: ["garage"], types: ["bookcase", "wardrobe", "counter", "fridge", "washer", "dryer"] },
  { name: "Outside", kinds: ["outdoor"], types: ["table-for-four", "table-for-two", "armchair", "plant"] },
];

export const TYPE_SHELVES: Shelf[] = [
  { name: "Seats", types: ["sofa", "armchair"] },
  { name: "Tables", types: ["coffee-table", "table-for-six", "table-for-four", "table-for-two", "desk"] },
  { name: "Beds", types: ["double-bed", "single-bed"] },
  { name: "Storage", types: ["wardrobe", "bookcase", "sideboard", "nightstand"] },
  { name: "Kitchen", types: ["counter", "drawers", "sink", "stove", "fridge"] },
  { name: "Bathroom", types: ["bathtub", "shower", "toilet", "washbasin"] },
  { name: "Laundry", types: ["washer", "dryer"] },
  { name: "Lamps and more", types: ["floor-lamp", "television", "plant"] },
];

const ALSO_CALLED: Partial<Record<FurnitureType, string>> = {
  sofa: "couch settee",
  armchair: "chair seat",
  television: "tv screen",
  bookcase: "bookshelf shelf shelves",
  "floor-lamp": "light",
  plant: "tree flower",
  "table-for-six": "dining chairs",
  "table-for-four": "dining chairs",
  "table-for-two": "dining chairs",
  sideboard: "cabinet dresser",
  fridge: "refrigerator freezer",
  counter: "worktop cabinet",
  drawers: "cabinet",
  stove: "oven cooker",
  "double-bed": "queen king",
  "single-bed": "twin",
  nightstand: "bedside table",
  wardrobe: "closet",
  bathtub: "bath",
  toilet: "wc",
  washbasin: "sink",
  washer: "washing machine",
  desk: "chair table",
};

export function shelfForRoom(kind: RoomKind | undefined): Shelf {
  return ROOM_SHELVES.find(({ kinds }) => kind !== undefined && kinds.includes(kind)) ?? itemAt(ROOM_SHELVES, 0);
}

export function findFurniture(query: string): FurnitureType[] {
  const wanted = wordsIn(query);
  return FURNITURE_TYPES.filter((type) => {
    const known = wordsIn(`${nameOfType(type)} ${ALSO_CALLED[type] ?? ""}`);
    return wanted.every((word) => known.some((one) => one.startsWith(word)));
  });
}

function wordsIn(text: string): string[] {
  return text.toLowerCase().split(/\s+/u).filter(Boolean);
}
