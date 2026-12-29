import { transaction } from "../database.ts";
import type { Client, Pool } from "../database.ts";
import { itemAt } from "../item-at.ts";
import type { PublishedProduct } from "../types.ts";
import { JobLostError } from "./job-lost-error.ts";

export type HeldJob = { id: string; token: string };

export type ClaimedJob = HeldJob & {
  expiresAt: Date;
  productId: string;
  mounting: string;
  pictureKey: string;
  published: PublishedProduct;
  handedIn: string[];
  triedSeeds: number[];
};

export const JOBS_OF_STORES =
  "model_jobs j JOIN products p ON p.id = j.product_id JOIN sources s ON s.id = p.source_id";
export const MAY_HAVE_MODEL = "p.published->>'category' <> 'rug'";
export const IS_WANTED = `s.enabled AND s.make_models AND ${MAY_HAVE_MODEL}
  AND p.state = 'published' AND p.published->'images'->0->>'key' = j.picture_key`;

const LEASE_MINUTES = 15;
const MAX_ATTEMPTS = 3;
const FIRST_RETRY_MINUTES = 5;

export async function claimJobs(pool: Pool, limit: number): Promise<ClaimedJob[]> {
  await giveUpOnAbandoned(pool);
  const { rows } = await pool.query<ClaimedJob>(
    `WITH next AS (
       SELECT j.id FROM ${JOBS_OF_STORES}
       WHERE j.status = 'waiting' AND j.attempts < $3 AND j.next_attempt_at <= now()
         AND (j.lease_expires_at IS NULL OR j.lease_expires_at <= now()) AND ${IS_WANTED}
       ORDER BY j.placed DESC, j.id LIMIT $1 FOR UPDATE OF j SKIP LOCKED
     ), claimed AS (
       UPDATE model_jobs j SET attempts = attempts + 1, lease_token = lease_token + 1, lease_expires_at = now() + $2 * interval '1 minute'
       FROM next WHERE j.id = next.id RETURNING j.*
     )
     SELECT c.id, c.lease_token AS token, c.lease_expires_at AS "expiresAt", c.product_id AS "productId", c.picture_key AS "pictureKey",
       p.mounting, p.published, ARRAY(SELECT generator FROM model_drafts d WHERE d.job_id = c.id ORDER BY generator) AS "handedIn",
       ARRAY(SELECT d.seed::float8 FROM model_drafts d JOIN model_jobs o ON o.id = d.job_id
         WHERE o.product_id = c.product_id AND o.picture_key = c.picture_key AND o.round < c.round ORDER BY d.id) AS "triedSeeds"
     FROM claimed c JOIN products p ON p.id = c.product_id ORDER BY c.placed DESC, c.id`,
    [limit, LEASE_MINUTES, MAX_ATTEMPTS],
  );
  return rows;
}

export async function assertHeld(client: Client, { id, token }: HeldJob): Promise<void> {
  const { rowCount } = await client.query(
    `SELECT 1 FROM ${JOBS_OF_STORES}
     WHERE j.id = $1 AND j.lease_token = $2 AND j.status = 'waiting' AND j.lease_expires_at > now() AND s.enabled AND s.make_models
       AND ${MAY_HAVE_MODEL}
     FOR UPDATE OF j`,
    [id, token],
  );
  if (rowCount !== 1) {
    throw new JobLostError(id);
  }
}

export async function whileHeld<Result>(
  pool: Pool,
  job: HeldJob,
  work: (client: Client) => Promise<Result>,
): Promise<Result> {
  return transaction(pool, async (client) => {
    await assertHeld(client, job);
    return work(client);
  });
}

export async function renewJob(pool: Pool, job: HeldJob): Promise<Date> {
  return whileHeld(pool, job, async (client) => {
    const { rows } = await client.query<{ end: Date }>(
      `UPDATE model_jobs SET lease_expires_at = now() + $2 * interval '1 minute' WHERE id = $1 RETURNING lease_expires_at AS "end"`,
      [job.id, LEASE_MINUTES],
    );
    return itemAt(rows, 0).end;
  });
}

export async function finishJob(pool: Pool, job: HeldJob): Promise<boolean> {
  return whileHeld(pool, job, async (client) => {
    const { rowCount } = await client.query(
      `UPDATE model_jobs SET status = 'drafted', lease_expires_at = NULL, error = NULL, finished_at = now()
       WHERE id = $1 AND EXISTS (SELECT 1 FROM model_drafts WHERE job_id = $1 AND shape_key IS NOT NULL)`,
      [job.id],
    );
    return rowCount === 1;
  });
}

export async function failJob(pool: Pool, job: HeldJob, reason: string): Promise<void> {
  await whileHeld(pool, job, async (client) =>
    client.query(
      `UPDATE model_jobs SET lease_expires_at = NULL, error = $2,
         status = CASE WHEN attempts >= $3 THEN 'failed' ELSE 'waiting' END,
         finished_at = CASE WHEN attempts >= $3 THEN now() END,
         next_attempt_at = now() + $4 * power(4, attempts) * interval '1 minute'
       WHERE id = $1`,
      [job.id, reason, MAX_ATTEMPTS, FIRST_RETRY_MINUTES],
    ),
  );
}

export async function releaseJob(pool: Pool, job: HeldJob): Promise<void> {
  await whileHeld(pool, job, async (client) =>
    client.query("UPDATE model_jobs SET lease_expires_at = NULL, attempts = attempts - 1 WHERE id = $1", [job.id]),
  );
}

async function giveUpOnAbandoned(pool: Pool): Promise<void> {
  await pool.query(
    `UPDATE model_jobs SET status = 'failed', lease_expires_at = NULL, finished_at = now(),
       error = 'The worker stopped answering during the last try.'
     WHERE status = 'waiting' AND attempts >= $1 AND lease_expires_at <= now()`,
    [MAX_ATTEMPTS],
  );
}
