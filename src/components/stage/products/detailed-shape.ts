import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { recolor } from "../recolor.ts";
import { FLOYD_BED, THOMPSON_BED } from "./beds.ts";
import { FELIX_RUG } from "./felix-rug.ts";
import { fitTo } from "./fit-to.ts";
import { modularSeat } from "./modular-seat.ts";
import type { ProductModel } from "./product-model.ts";
import { CARMINE_SOFA, CLARA_CHAIR, FORM_SECTIONAL, KOVA_ARMCHAIR, LIDO_SECTIONAL, RIO_OTTOMAN } from "./seats.ts";
import { LIFT_OFF_TABLE, RELAY_TABLE, TITLE_SHELVES } from "./tables-and-shelves.ts";

const DESIGNS: [string, ProductModel][] = [
  ["medley:Rio Grand Ottoman", RIO_OTTOMAN],
  ["medley:Clara Swivel Chair", CLARA_CHAIR],
  ["floyd:Two-Piece Form Sectional", FORM_SECTIONAL],
  ["floyd:The Lift Off Coffee Table", LIFT_OFF_TABLE],
  ["floyd:The Floyd Bed - Original", FLOYD_BED],
  ["floyd:The Floyd Bed in Oak", FLOYD_BED],
  ["floyd:The Floyd Bed In Color", FLOYD_BED],
  ["albany-park:Kova Box Armchair", KOVA_ARMCHAIR],
  ["albany-park:Lido Chaise Sectional", LIDO_SECTIONAL],
  ["maiden-home:The Thompson Canopy Bed", THOMPSON_BED],
  ["maiden-home:The Carmine Sofa", CARMINE_SOFA],
  ["burrow:Felix Rug", FELIX_RUG],
  ["burrow:Relay Outdoor Coffee Table", RELAY_TABLE],
  ["burrow:Title Triple Fully Open Bookshelf", TITLE_SHELVES],
];

export function detailedShape(product: ShownProduct): BufferGeometry | null {
  const [store = ""] = product.productId.split(":");
  const design = DESIGNS.find(([name]) => `${store}:${product.title}`.startsWith(name));
  const models = [design ? design[1] : null, modularSeat(product, store)];
  for (const model of models) {
    const shape = model ? fitTo(product, model) : null;
    if (model && shape) {
      return inColor(shape, model, product.look?.color ?? null);
    }
  }
  return null;
}

function inColor(shape: BufferGeometry, { recolored }: ProductModel, color: string | null): BufferGeometry {
  if (color !== null && recolored) {
    recolor(shape, recolored, color);
  }
  return shape;
}
