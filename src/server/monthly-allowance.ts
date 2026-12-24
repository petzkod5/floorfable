import { z } from "zod";

import { wasTurnedAway } from "./claude-error.ts";
import { db } from "./db.ts";
import { findSetting, isProduction } from "./env.ts";

type Payment = { userId: string; work: "search" | "reading" };

const LIMIT_ONLINE = 30;
const limitSchema = z.coerce.number().int().positive();

export class AllowanceUsedUpError extends Error {
  override name = "AllowanceUsedUpError";
}

export async function payFromAllowance<Result>(
  { userId, work }: Payment,
  askClaude: () => Promise<Result>,
): Promise<Result> {
  await spend({ userId, work });
  try {
    return await askClaude();
  } catch (error) {
    if (wasTurnedAway(error)) {
      await giveBack({ userId, work });
    }
    throw error;
  }
}

async function spend({ userId, work }: Payment): Promise<void> {
  const limit = monthlyLimit();
  const month = new Date().toISOString().slice(0, "2026-12".length);
  const database = await db();
  const { changes } = database
    .prepare(
      `INSERT INTO paid_work (user_id, work, month, count) VALUES (?, ?, ?, 1)
       ON CONFLICT (user_id, work) DO UPDATE SET
         count = CASE WHEN month = excluded.month THEN count + 1 ELSE 1 END,
         month = excluded.month
       WHERE month <> excluded.month OR count < ?`,
    )
    .run(userId, work, month, limit);
  if (changes === 0) {
    throw new AllowanceUsedUpError(
      `You've reached this month's limit of ${limit} floor plans. You can have more read from the 1st.`,
    );
  }
}

async function giveBack({ userId, work }: Payment): Promise<void> {
  const database = await db();
  database
    .prepare("UPDATE paid_work SET count = count - 1 WHERE user_id = ? AND work = ? AND count > 0")
    .run(userId, work);
}

function monthlyLimit(): number {
  const setting = findSetting("READINGS_PER_MONTH");
  if (setting === null) {
    return isProduction() ? LIMIT_ONLINE : Infinity;
  }
  const limit = limitSchema.safeParse(setting);
  if (!limit.success) {
    throw new Error(`READINGS_PER_MONTH must be a whole number above 0, not ${setting}.`);
  }
  return limit.data;
}
