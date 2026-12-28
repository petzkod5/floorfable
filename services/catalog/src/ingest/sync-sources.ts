import { transaction } from "../database.ts";
import type { Client, Pool } from "../database.ts";
import type { Source } from "../sources.ts";

type Overrides = { mirrorUnconfirmed: boolean; modelUnconfirmed: boolean };

const NONE: Overrides = { mirrorUnconfirmed: false, modelUnconfirmed: false };

export async function syncSources(pool: Pool, sources: readonly Source[], overrides: Overrides = NONE): Promise<void> {
  await transaction(pool, async (client) => {
    await Array.fromAsync(sources, async (source) => saveSource(client, source, overrides));
    await client.query("UPDATE sources SET enabled = false WHERE NOT id = ANY($1)", [sources.map(({ id }) => id)]);
    await client.query("UPDATE sources SET lease_owner = NULL, lease_expires_at = NULL WHERE NOT enabled");
    await client.query(
      `UPDATE scrape_runs SET status = 'failed', finished_at = now(), error = 'The store was switched off.'
       WHERE status = 'running' AND source_id IN (SELECT id FROM sources WHERE NOT enabled)`,
    );
    await client.query(
      `UPDATE products SET state = 'archived', staging_reasons = '{source-removed}', updated_at = now()
       WHERE state <> 'archived' AND source_id IN (SELECT id FROM sources WHERE NOT enabled)`,
    );
  });
}

async function saveSource(client: Client, source: Source, overrides: Overrides): Promise<void> {
  const { id, name, type, baseUrl, enabled } = source;
  const mayMirror = source.imageRightsConfirmed || overrides.mirrorUnconfirmed;
  const mayModel = mayMirror && (source.modelRightsConfirmed || overrides.modelUnconfirmed);
  await client.query(
    `INSERT INTO sources (id, name, type, base_url, enabled, mirror_images, make_models) VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (id) DO UPDATE SET name = excluded.name, type = excluded.type, base_url = excluded.base_url,
       next_run_at = CASE WHEN excluded.enabled AND NOT sources.enabled THEN now() ELSE sources.next_run_at END,
       enabled = excluded.enabled, mirror_images = excluded.mirror_images, make_models = excluded.make_models AND NOT sources.models_refused`,
    [id, name, type, baseUrl, enabled, mayMirror, mayModel],
  );
}
