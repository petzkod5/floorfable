import type { Client } from "../database.ts";
import type { PublishedImage, PublishedProduct, PublishedVariant } from "../types.ts";
import { placeable } from "./placeable.ts";
import type { ImageRow, ProductRow, VariantRow } from "./rows.ts";
import { stagingReasons } from "./staging-reasons.ts";
import type { StagingReason } from "./staging-reasons.ts";

type Verdict = { id: string; reasons: readonly StagingReason[]; published: PublishedProduct };

export async function applyGate(client: Client, productIds: readonly string[]): Promise<void> {
  const products = await client.query<ProductRow>(
    `SELECT id, url, title, brand, description, category, published FROM products WHERE id = ANY($1) AND state <> 'archived' ORDER BY id FOR UPDATE`,
    [productIds],
  );
  const variants = await client.query<VariantRow>(
    "SELECT * FROM product_variants WHERE product_id = ANY($1) AND active ORDER BY position",
    [productIds],
  );
  const images = await client.query<ImageRow>(
    "SELECT * FROM product_images WHERE product_id = ANY($1) AND status = 'stored' ORDER BY active DESC, position",
    [productIds],
  );
  const variantsOf = Map.groupBy(variants.rows, (variant) => variant.product_id);
  const imagesOf = Map.groupBy(images.rows, (image) => image.product_id);
  const verdicts = products.rows.map((product) =>
    judge(product, variantsOf.get(product.id) ?? [], newestPictures(imagesOf.get(product.id) ?? [])),
  );
  await stage(
    client,
    verdicts.filter(({ reasons }) => reasons.length > 0),
  );
  await publish(
    client,
    verdicts.filter(({ reasons }) => reasons.length === 0),
  );
}

function judge(product: ProductRow, options: readonly VariantRow[], pictures: readonly ImageRow[]): Verdict {
  return {
    id: product.id,
    reasons: stagingReasons(product, options, pictures.length),
    published: {
      url: product.url,
      title: product.title,
      brand: product.brand,
      description: product.description ?? "",
      category: product.category ?? "",
      images: pictures.map((picture) => toPublishedImage(picture)),
      variants: withRetired(options, product.published),
    },
  };
}

async function stage(client: Client, verdicts: readonly Verdict[]): Promise<void> {
  if (verdicts.length > 0) {
    await client.query(
      `UPDATE products p SET state = 'staged', staging_reasons = v.reasons
       FROM jsonb_to_recordset($1::jsonb) AS v(id text, reasons text[])
       WHERE p.id = v.id AND (p.state <> 'staged' OR p.staging_reasons <> v.reasons)`,
      [JSON.stringify(verdicts.map(({ id, reasons }) => ({ id, reasons })))],
    );
  }
}

async function publish(client: Client, verdicts: readonly Verdict[]): Promise<void> {
  if (verdicts.length > 0) {
    await client.query(
      `UPDATE products p SET state = 'published', staging_reasons = '{}', updated_at = now(),
         published_at = coalesce(p.published_at, now()), published = v.published
       FROM jsonb_to_recordset($1::jsonb) AS v(id text, published jsonb)
       WHERE p.id = v.id AND (p.state <> 'published' OR p.published IS DISTINCT FROM v.published)`,
      [JSON.stringify(verdicts.map(({ id, published }) => ({ id, published })))],
    );
  }
}

function newestPictures(stored: readonly ImageRow[]): readonly ImageRow[] {
  const current = stored.filter(({ active }) => active);
  return current.length > 0 ? current : stored;
}

function withRetired(options: readonly VariantRow[], before: PublishedProduct | null): PublishedVariant[] {
  const live = options.map((option) => placeable(option)).filter((variant) => variant !== null);
  const liveIds = new Set(live.map(({ id }) => id));
  const retired = (before?.variants ?? [])
    .filter(({ id }) => !liveIds.has(id))
    .map((variant) => ({ ...variant, active: false, inStock: false }));
  return [...live, ...retired];
}

function toPublishedImage(row: ImageRow): PublishedImage {
  return { key: row.storage_key, thumbnailKey: row.thumbnail_key, widthPx: row.width_px, heightPx: row.height_px };
}
