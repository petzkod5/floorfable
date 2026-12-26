import type { Client } from "../database.ts";
import { PARSER_VERSION } from "../dimensions/parse.ts";
import type { ProductRecord } from "../types.ts";
import type { Lease } from "./types.ts";

export async function saveListings(client: Client, lease: Lease, products: readonly ProductRecord[]): Promise<void> {
  const unchanged = await lockAndFindUnchanged(client, products);
  await markSeen(
    client,
    lease,
    products.filter(({ id }) => unchanged.has(id)),
  );
  await upsertProducts(
    client,
    lease,
    products.filter(({ id }) => !unchanged.has(id)),
  );
}

async function lockAndFindUnchanged(client: Client, products: readonly ProductRecord[]): Promise<Set<string>> {
  const { rows } = await client.query<{ id: string; unchanged: boolean }>(
    `SELECT p.id, (p.url, p.title, p.brand, p.description, p.category, p.mounting, p.search_terms)
       IS NOT DISTINCT FROM (r.url, r.title, r.brand, coalesce(r.description, p.description), r.category, r.mounting, r."searchTerms") AS unchanged
     FROM products p JOIN jsonb_to_recordset($1::jsonb) AS r(id text, url text, title text, brand text, description text, category text, mounting text, "searchTerms" text) ON r.id = p.id
     ORDER BY p.id FOR UPDATE OF p`,
    [JSON.stringify(products)],
  );
  return new Set(rows.filter(({ unchanged }) => unchanged).map(({ id }) => id));
}

async function markSeen(client: Client, lease: Lease, products: readonly ProductRecord[]): Promise<void> {
  const readFromPage = products.filter(({ fromPage }) => fromPage).map(({ id }) => id);
  await client.query(
    `UPDATE products SET last_seen_run = $2, last_seen_at = now(),
       detail_checked_at = CASE WHEN id = ANY($3) THEN now() ELSE detail_checked_at END,
       detail_parser_version = CASE WHEN id = ANY($3) THEN $4::int ELSE detail_parser_version END,
       state = CASE WHEN state = 'archived' THEN 'staged' ELSE state END
     WHERE id = ANY($1)`,
    [products.map(({ id }) => id), lease.runId, readFromPage, PARSER_VERSION],
  );
}

async function upsertProducts(client: Client, lease: Lease, products: readonly ProductRecord[]): Promise<void> {
  if (products.length === 0) {
    return;
  }
  await client.query(
    `INSERT INTO products (id, source_id, external_id, url, title, brand, description, category, mounting, search_terms, last_seen_run, detail_checked_at, detail_parser_version)
     SELECT r.id, $2, r."externalId", r.url, r.title, r.brand, r.description, r.category, r.mounting, r."searchTerms", $3,
       CASE WHEN r."fromPage" THEN now() END, CASE WHEN r."fromPage" THEN $4::int END
     FROM jsonb_to_recordset($1::jsonb) AS r(id text, "externalId" text, url text, title text, brand text, description text, category text, mounting text, "searchTerms" text, "fromPage" boolean)
     ORDER BY r.id
     ON CONFLICT (id) DO UPDATE SET url = excluded.url, title = excluded.title, brand = excluded.brand,
       description = coalesce(excluded.description, products.description),
       category = excluded.category, mounting = excluded.mounting, search_terms = excluded.search_terms, last_seen_run = excluded.last_seen_run, last_seen_at = now(),
       detail_checked_at = coalesce(excluded.detail_checked_at, products.detail_checked_at),
       detail_parser_version = coalesce(excluded.detail_parser_version, products.detail_parser_version),
       state = CASE WHEN products.state = 'archived' THEN 'staged' ELSE products.state END`,
    [JSON.stringify(products), lease.sourceId, lease.runId, PARSER_VERSION],
  );
}
