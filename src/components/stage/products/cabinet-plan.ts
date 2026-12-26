import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { splitInto } from "./carcass.ts";
import { countIn } from "./naming.ts";

export type Front = "drawers" | "doors" | "open";
export type CabinetPlan = { fronts: Front[]; rows: number };

const DRAWER_HEIGHT = 0.24;
const DRAWER_WIDTH = 0.8;
const NARROWEST_DRAWER = 0.35;
const DOOR_WIDTH = 0.5;
const MOST_COLUMNS = 3;

export function planCabinet(product: ShownProduct, bodyHeight: number): CabinetPlan {
  const { width } = product;
  const front = frontOf(product);
  if (front === "drawers") {
    return planDrawers(product, bodyHeight);
  }
  const columns = countIn(product, "door") ?? splitInto(width, DOOR_WIDTH);
  const fronts = Array.from({ length: columns }, (_, column) =>
    front === "mixed" ? mixedFront(column, columns) : front,
  );
  return { fronts, rows: 1 };
}

function frontOf(product: ShownProduct): Front | "mixed" {
  const { title, look } = product;
  if (countIn(product, "drawer") !== null) {
    return "drawers";
  }
  if (/\bdoors?\b/iu.test(title)) {
    return "doors";
  }
  if (/\b(?:open|shelf|shelves)\b/iu.test(title)) {
    return "open";
  }
  if (look?.category === "tv-stand") {
    return "mixed";
  }
  return look?.category === "dresser" || look?.category === "nightstand" ? "drawers" : "doors";
}

function mixedFront(column: number, columns: number): Front {
  return columns > 2 && (column === 0 || column === columns - 1) ? "doors" : "open";
}

function planDrawers(product: ShownProduct, bodyHeight: number): CabinetPlan {
  const { width } = product;
  const count = countIn(product, "drawer");
  const columns =
    count === null ? splitInto(width, DRAWER_WIDTH) : columnsFor(count, { width, share: width / bodyHeight });
  const rows = count === null ? splitInto(bodyHeight, DRAWER_HEIGHT) : count / columns;
  return { fronts: Array.from({ length: columns }, () => "drawers"), rows };
}

function columnsFor(count: number, { width, share }: { width: number; share: number }): number {
  const fitting = Array.from({ length: MOST_COLUMNS }, (_, index) => MOST_COLUMNS - index).find(
    (columns) => count % columns === 0 && width / columns >= NARROWEST_DRAWER && share > columns * 0.75,
  );
  return fitting ?? 1;
}
