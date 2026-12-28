import { transaction } from "../database.ts";
import type { Client, Pool } from "../database.ts";
import type { ReviewRequest } from "../review-contract.ts";
import { IS_WANTED, JOBS_OF_STORES } from "./jobs.ts";
import { ReviewRefusedError } from "./review-refused-error.ts";

type Review = { choice: string; draft: string | null; quarterTurns: number; reviewer: string };

export async function saveReview(pool: Pool, jobId: string, request: ReviewRequest): Promise<void> {
  const review: Review = { draft: null, quarterTurns: 0, ...request };
  await transaction(pool, async (client) => {
    if (!(await insertReview(client, jobId, review))) {
      await assertSavedBefore(client, jobId, review);
    } else if (review.choice === "again") {
      await queueNextRound(client, jobId);
    }
  });
}

async function insertReview(client: Client, jobId: string, review: Review): Promise<boolean> {
  const { choice, draft, quarterTurns, reviewer } = review;
  const { rowCount } = await client.query(
    `INSERT INTO model_reviews (job_id, choice, draft_id, quarter_turns, reviewer_id)
     SELECT j.id, $2::text, d.id, $4, $5
     FROM ${JOBS_OF_STORES} LEFT JOIN model_drafts d ON d.job_id = j.id AND d.id = $3 AND d.shape_key IS NOT NULL
     WHERE j.id = $1 AND ${IS_WANTED} AND (j.status = 'drafted' OR (j.status = 'failed' AND $2 = 'again'))
       AND ($2 <> 'picked' OR d.id IS NOT NULL)
     ON CONFLICT (job_id) DO NOTHING`,
    [jobId, choice, draft, quarterTurns, reviewer],
  );
  return rowCount === 1;
}

async function assertSavedBefore(client: Client, jobId: string, wanted: Review): Promise<void> {
  const { rows } = await client.query<Review>(
    `SELECT choice, draft_id AS draft, quarter_turns AS "quarterTurns", reviewer_id AS reviewer FROM model_reviews WHERE job_id = $1`,
    [jobId],
  );
  const [saved] = rows;
  if (!saved) {
    throw new ReviewRefusedError(
      "This can't be chosen any more: the product, its picture or its store has changed since these models were made.",
    );
  }
  const isSame =
    saved.choice === wanted.choice &&
    saved.draft === wanted.draft &&
    saved.quarterTurns === wanted.quarterTurns &&
    saved.reviewer === wanted.reviewer;
  if (!isSame) {
    throw new ReviewRefusedError("Someone has already chosen for this product, so this choice wasn't saved.");
  }
}

async function queueNextRound(client: Client, jobId: string): Promise<void> {
  await client.query(
    `INSERT INTO model_jobs (product_id, picture_key, placed, round)
     SELECT product_id, picture_key, placed, round + 1 FROM model_jobs WHERE id = $1`,
    [jobId],
  );
}
