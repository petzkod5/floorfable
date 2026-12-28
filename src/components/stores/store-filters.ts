import type { ArrangedPiece } from "../../lib/arrangement.ts";
import type { FurnitureType } from "../../lib/plan/furniture/catalog.ts";
import { toCentimeters } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";
import type { StoreProduct } from "../../lib/store-furniture.ts";

export type StoreFilters = {
  query: string;
  room: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  maxWidth: string;
  maxDepth: string;
  isInStock: boolean;
};

export type StoreBrowsing = { filters: StoreFilters; isFiltering: boolean; opened: StoreProduct | null };

const NO_FILTERS: StoreFilters = {
  query: "",
  room: "",
  category: "",
  minPrice: "",
  maxPrice: "",
  maxWidth: "",
  maxDepth: "",
  isInStock: false,
};
const SOLD_AS: Partial<Record<FurnitureType, string>> = {
  sofa: "sofa",
  armchair: "armchair",
  "coffee-table": "coffee-table",
  television: "tv-stand",
  bookcase: "bookcase",
  "floor-lamp": "lamp",
  "table-for-six": "dining-table",
  "table-for-four": "dining-table",
  "table-for-two": "dining-table",
  sideboard: "cabinet",
  "double-bed": "bed",
  "single-bed": "bed",
  nightstand: "nightstand",
  wardrobe: "wardrobe",
  washbasin: "bathroom-vanity",
  desk: "desk",
};

export function filtersLike(piece: ArrangedPiece | null): StoreFilters {
  return { ...NO_FILTERS, category: piece ? (categoryOf(piece) ?? "") : "" };
}

function categoryOf(piece: ArrangedPiece): string | undefined {
  if (piece.kind === "cabinet") {
    return undefined;
  }
  return piece.kind === "product" ? piece.look?.category : SOLD_AS[piece.type];
}

export function countFilters(filters: StoreFilters): number {
  return Object.values({ ...filters, query: "" }).filter((value) => value !== "" && value !== false).length;
}

export function toSearch(filters: StoreFilters, units: Units): string {
  const { query, room, category, minPrice, maxPrice, maxWidth, maxDepth, isInStock } = filters;
  const asked = {
    q: query.trim(),
    room,
    category,
    minPrice: plain(minPrice),
    maxPrice: plain(maxPrice),
    maxWidth: inCentimeters(maxWidth, units),
    maxDepth: inCentimeters(maxDepth, units),
    inStock: isInStock ? "true" : "",
  };
  return new URLSearchParams(Object.entries(asked).filter(([, value]) => value !== "")).toString();
}

function plain(amount: string): string {
  return amount === "" ? "" : String(Number(amount));
}

function inCentimeters(length: string, units: Units): string {
  return length === "" ? "" : String(toCentimeters(Number(length), units));
}
