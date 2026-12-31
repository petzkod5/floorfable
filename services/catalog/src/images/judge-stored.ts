import type { Pool } from "../database.ts";
import type { PrivateStorage } from "../storage.ts";
import { judgeBackdrop } from "./backdrop.ts";
import type { Backdrop } from "./backdrop.ts";

type JudgeDeps = { pool: Pool; storage: Pick<PrivateStorage, "getPrivate"> };

export async function judgeNextStored({ pool, storage }: JudgeDeps): Promise<boolean> {
  const { rows } = await pool.query<{ key: string }>(
    `SELECT storage_key AS key FROM product_images WHERE status = 'stored' AND backdrop IS NULL ORDER BY id LIMIT 1`,
  );
  const [next] = rows;
  if (!next) {
    return false;
  }
  const backdrop = await judge(await storage.getPrivate(next.key));
  await pool.query(
    "UPDATE product_images SET backdrop = $2 WHERE storage_key = $1 AND status = 'stored' AND backdrop IS NULL",
    [next.key, backdrop],
  );
  return true;
}

async function judge(picture: Buffer | null): Promise<Backdrop> {
  try {
    return picture ? await judgeBackdrop(picture) : "other";
  } catch {
    return "other";
  }
}
