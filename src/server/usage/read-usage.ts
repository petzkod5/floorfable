import { sql } from "kysely";

import type { UsageQuestion, UsageReply } from "../../lib/usage.ts";
import { currentDatabase } from "../current-database.ts";
import { countNewcomers } from "./count-newcomers.ts";
import { countUses } from "./count-uses.ts";
import { readHistory } from "./history.ts";
import type { History } from "./history.ts";
import { judgeReadings } from "./judge-readings.ts";
import { findLeftOut } from "./left-out.ts";
import { findPeriod } from "./period.ts";
import type { Period } from "./period.ts";
import { sumSpending } from "./sum-spending.ts";

export async function readUsage({ period: choice, leavesOutAdmins }: UsageQuestion): Promise<UsageReply> {
  const history = await readHistory();
  const period = findPeriod(choice, new Date(), history);
  const { marked, markedAndAdmins } = await findLeftOut();
  const leftOut = leavesOutAdmins ? markedAndAdmins : marked;
  const { readings, homesRead } = await judgeReadings(period, leftOut);
  return {
    period: choice,
    leavesOutAdmins,
    spans: period.spans,
    ...describeHistory(history, period),
    costs: { ...(await sumSpending(period, leftOut)), homesRead },
    uses: await countUses(period, leftOut, leavesOutAdmins),
    newcomers: await countNewcomers(period, leftOut),
    readings,
    storedBytes: await sumStored(),
  };
}

function describeHistory(history: History, { from }: Period): Pick<UsageReply, "recordedSince" | "completeSince"> {
  const { recordedSince, completeSince } = history;
  const isCutOff = recordedSince !== null && completeSince !== null && recordedSince < completeSince;
  return {
    recordedSince: recordedSince && recordedSince > from ? recordedSince.setUTCHours(0, 0, 0, 0) : null,
    completeSince: isCutOff && completeSince > from ? completeSince.getTime() : null,
  };
}

async function sumStored(): Promise<number> {
  const { rows } = await sql<{ bytes: number }>`
    SELECT coalesce(sum(size), 0) AS bytes FROM pictures WHERE is_stored AND NOT is_lost
  `.execute(currentDatabase());
  return rows[0]?.bytes ?? 0;
}
