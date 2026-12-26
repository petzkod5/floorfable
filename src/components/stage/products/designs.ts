import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { arcanaSectional } from "./arcana-sectional.ts";
import { FLOYD_BED, THOMPSON_BED } from "./beds.ts";
import { CELINE_SOFA } from "./celine-sofa.ts";
import { FELIX_RUG } from "./felix-rug.ts";
import { milesModules } from "./miles-modules.ts";
import type { ProductModel } from "./product-model.ts";
import { CARMINE_SOFA, CLARA_CHAIR, FORM_SECTIONAL, KOVA_ARMCHAIR, LIDO_SECTIONAL, RIO_OTTOMAN } from "./seats.ts";
import { MULBERRY_STOOL, TRIVENA_OTTOMAN } from "./shaped-stools.ts";
import { AIRMAIL_CHAIR, VESPER_CHAIR } from "./shell-chairs.ts";
import { LIFT_OFF_TABLE, RELAY_TABLE, TITLE_SHELVES } from "./tables-and-shelves.ts";
import { BURR_CHAIR, EIM_CHAIR, FELIX_CHAIR } from "./wood-chairs.ts";

type Design = ProductModel | ((product: ShownProduct) => ProductModel);

const SET_WITH_OTTOMAN = / with ottoman\b/iu;

const DESIGNS: [string, Design][] = [
  ["medley:Rio Grand Ottoman", RIO_OTTOMAN],
  ["medley:Clara Swivel Chair", CLARA_CHAIR],
  ["medley:Eim Accent Chair", EIM_CHAIR],
  ["medley:EIM Chair", EIM_CHAIR],
  ["medley:Burr Accent Chair", BURR_CHAIR],
  ["medley:Burr Chair", BURR_CHAIR],
  ["floyd:Two-Piece Form Sectional", FORM_SECTIONAL],
  ["floyd:The Lift Off Coffee Table", LIFT_OFF_TABLE],
  ["floyd:The Floyd Bed - Original", FLOYD_BED],
  ["floyd:The Floyd Bed in Oak", FLOYD_BED],
  ["floyd:The Floyd Bed In Color", FLOYD_BED],
  ["albany-park:Kova Box Armchair", KOVA_ARMCHAIR],
  ["albany-park:Lido Chaise Sectional", LIDO_SECTIONAL],
  ["maiden-home:The Thompson Canopy Bed", THOMPSON_BED],
  ["maiden-home:The Carmine Sofa", CARMINE_SOFA],
  ["maiden-home:The Miles Modular Sectional", milesModules],
  ["maiden-home:The Miles Modular Chair", milesModules],
  ["maiden-home:The Celine Sofa", CELINE_SOFA],
  ["maiden-home:The Arcana Sectional", arcanaSectional],
  ["maiden-home:The Felix Chair", FELIX_CHAIR],
  ["maiden-home:The Mulberry Ottoman", MULBERRY_STOOL],
  ["maiden-home:The Trivena Ottoman", TRIVENA_OTTOMAN],
  ["burrow:Airmail Chair", AIRMAIL_CHAIR],
  ["burrow:Vesper Lounge Chair", VESPER_CHAIR],
  ["burrow:Felix Rug", FELIX_RUG],
  ["burrow:Relay Outdoor Coffee Table", RELAY_TABLE],
  ["burrow:Title Triple Fully Open Bookshelf", TITLE_SHELVES],
];

export function designOf(product: ShownProduct, store: string): ProductModel | null {
  if (SET_WITH_OTTOMAN.test(product.title)) {
    return null;
  }
  const design = DESIGNS.find(([name]) => `${store}:${product.title}`.startsWith(name))?.[1];
  return typeof design === "function" ? design(product) : (design ?? null);
}
