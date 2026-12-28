import { transaction } from "../database.ts";
import type { Pool } from "../database.ts";
import type { PublicFolders } from "../storage.ts";
import { lockModelsOf, modelFolder } from "./store-lock.ts";

type TakeBackDeps = { pool: Pool; storage: PublicFolders };
export type TakenBack = { products: number; files: number };

export async function takeBackModels({ pool, storage }: TakeBackDeps, sourceId: string): Promise<TakenBack | null> {
  const products = await transaction(pool, async (client) => {
    await lockModelsOf(client, sourceId);
    const { rowCount: known } = await client.query(
      "UPDATE sources SET models_refused = true, make_models = false WHERE id = $1",
      [sourceId],
    );
    const { rowCount } = await client.query(
      "DELETE FROM published_models m USING products p WHERE p.id = m.product_id AND p.source_id = $1",
      [sourceId],
    );
    return known === 1 ? (rowCount ?? 0) : null;
  });
  return products === null ? null : { products, files: await storage.removeFolder(modelFolder(sourceId)) };
}

export async function allowModelsAgain(pool: Pool, sourceId: string): Promise<boolean> {
  const { rowCount } = await pool.query("UPDATE sources SET models_refused = false WHERE id = $1", [sourceId]);
  return rowCount === 1;
}
