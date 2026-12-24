import type { Client } from "../database.ts";

export type ProductPictures = { id: string; images: readonly string[] };

export async function saveImages(client: Client, products: readonly ProductPictures[]): Promise<void> {
  const pictures = products.flatMap(({ id, images }) =>
    images.map((url, index) => ({ productId: id, url, position: index + 1 })),
  );
  const listed = JSON.stringify(pictures);
  await client.query(
    `UPDATE product_images i SET active = false
     WHERE i.product_id = ANY($1) AND i.active AND (i.product_id, i.source_url) NOT IN (
       SELECT u."productId", u.url FROM jsonb_to_recordset($2::jsonb) AS u("productId" text, url text))`,
    [products.map(({ id }) => id), listed],
  );
  await client.query(
    `INSERT INTO product_images (product_id, source_url, position)
     SELECT u."productId", u.url, u.position FROM jsonb_to_recordset($1::jsonb) AS u("productId" text, url text, position int)
     ON CONFLICT (product_id, source_url) DO UPDATE SET position = excluded.position, active = true
     WHERE NOT product_images.active OR product_images.position <> excluded.position`,
    [listed],
  );
}
