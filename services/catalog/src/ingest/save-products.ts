import type { Client, Pool } from "../database.ts";
import { PARSER_VERSION } from "../dimensions/parse.ts";
import { applyGate } from "../publish/gate.ts";
import type { ProductRecord } from "../types.ts";
import { whileLeased } from "./leases.ts";
import { saveImages } from "./save-images.ts";
import { saveListings } from "./save-listings.ts";
import type { Lease } from "./types.ts";

const KEEPS_PAGE_SIZE =
  "(product_variants.from_page AND NOT excluded.from_page AND num_nulls(excluded.width_cm, excluded.depth_cm, excluded.height_cm) > 0)";
const SIZE_COLUMNS = [
  "width_cm",
  "depth_cm",
  "height_cm",
  "height_nominal",
  "dimensions_source",
  "from_page",
  "parser_version",
];
const OPTION_COLUMNS = ["position", "title", "sku", "price_cents", "compare_at_cents", "currency", "in_stock"];
const NEXT_VALUES = new Map([
  ...OPTION_COLUMNS.map((column) => [column, `excluded.${column}`] as const),
  ...SIZE_COLUMNS.map(
    (column) =>
      [column, `CASE WHEN ${KEEPS_PAGE_SIZE} THEN product_variants.${column} ELSE excluded.${column} END`] as const,
  ),
  ["active", "true"] as const,
]);
const UPDATED_COLUMNS = [...NEXT_VALUES].map(([column, value]) => `${column} = ${value}`).join(", ");
const HAS_CHANGED = `(${[...NEXT_VALUES.keys()].map((column) => `product_variants.${column}`).join(", ")}) IS DISTINCT FROM (${[...NEXT_VALUES.values()].join(", ")})`;

export async function saveProducts(pool: Pool, lease: Lease, records: readonly ProductRecord[]): Promise<void> {
  const products = eachOnceInOrder(records);
  if (products.length === 0) {
    return;
  }
  await whileLeased(pool, lease, async (client) => {
    await saveListings(client, lease, products);
    await upsertVariants(client, products);
    await saveImages(
      client,
      products.filter(({ images }) => images.length > 0),
    );
    await applyGate(
      client,
      products.map(({ id }) => id),
    );
  });
}

function eachOnceInOrder(records: readonly ProductRecord[]): ProductRecord[] {
  const byId = new Map(records.map((record) => [record.id, record]));
  return [...byId.values()].toSorted((one, other) => (one.id < other.id ? -1 : 1));
}

async function upsertVariants(client: Client, products: readonly ProductRecord[]): Promise<void> {
  const variants = products.flatMap((product) =>
    product.variants.map((variant, position) => ({
      ...variant,
      ...variant.dimensions,
      productId: product.id,
      position,
      fromPage: product.fromPage && variant.dimensionsSource !== null,
    })),
  );
  await client.query(
    "UPDATE product_variants SET active = false WHERE product_id = ANY($1) AND active AND NOT id = ANY($2)",
    [products.map(({ id }) => id), variants.map(({ id }) => id)],
  );
  await client.query(
    `INSERT INTO product_variants (id, product_id, external_id, position, title, sku, price_cents, compare_at_cents, currency, in_stock,
       width_cm, depth_cm, height_cm, height_nominal, dimensions_source, from_page, parser_version)
     SELECT v.id, v."productId", v."externalId", v.position, v.title, v.sku, v."priceCents", v."compareAtCents", v.currency, v."inStock",
       v."widthCm", v."depthCm", v."heightCm", v."heightNominal", v."dimensionsSource", v."fromPage", $2
     FROM jsonb_to_recordset($1::jsonb) AS v(id text, "productId" text, "externalId" text, position int, title text, sku text, "priceCents" bigint, "compareAtCents" bigint,
       currency text, "inStock" boolean, "widthCm" float8, "depthCm" float8, "heightCm" float8, "heightNominal" boolean, "dimensionsSource" text, "fromPage" boolean)
     ON CONFLICT (id) DO UPDATE SET ${UPDATED_COLUMNS} WHERE ${HAS_CHANGED}`,
    [JSON.stringify(variants), PARSER_VERSION],
  );
}
