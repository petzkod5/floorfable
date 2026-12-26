import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { fitTo } from "./fit-to.ts";
import { generalBed } from "./general-bed.ts";
import { generalCabinet } from "./general-cabinet.ts";
import { generalRug } from "./general-rug.ts";
import { generalShelves } from "./general-shelves.ts";
import { generalStool } from "./general-stool.ts";
import { generalTable } from "./general-table.ts";
import type { ProductModel } from "./product-model.ts";

const MODELS = new Map<string, (product: ShownProduct) => ProductModel>([
  ["bed", generalBed],
  ["coffee-table", generalTable],
  ["side-table", generalTable],
  ["console-table", generalTable],
  ["dining-table", generalTable],
  ["desk", generalTable],
  ["table", generalTable],
  ["outdoor-table", generalTable],
  ["bookcase", generalShelves],
  ["dresser", generalCabinet],
  ["nightstand", generalCabinet],
  ["cabinet", generalCabinet],
  ["tv-stand", generalCabinet],
  ["wardrobe", generalCabinet],
  ["stool", generalStool],
  ["bench", generalStool],
  ["rug", generalRug],
]);

export function generalShape(product: ShownProduct): BufferGeometry | null {
  const modelFor = MODELS.get(product.look?.category ?? "");
  return modelFor ? fitTo(product, modelFor(product)) : null;
}
