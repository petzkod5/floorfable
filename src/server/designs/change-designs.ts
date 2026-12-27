import { sql } from "kysely";

import type { BUSY } from "../../lib/auth-messages.ts";
import { currentDatabase, transact } from "../current-database.ts";
import { holdPerson, writeWhileSignedIn } from "../people.ts";
import type { SignedInUser } from "../people.ts";
import { recordUse } from "../usage/record-use.ts";
import type { UsageEvent } from "../usage/record-use.ts";
import { endDesigns } from "./end-designs.ts";

type Change<Result> = (events: UsageEvent[]) => Promise<Result> | Result;
type Changed<Result> = { result: Result; events: UsageEvent[] };

export async function changeOwnDesigns<Result>(
  user: SignedInUser,
  change: Change<Result>,
): Promise<Result | "signed-out" | typeof BUSY> {
  const changed = await writeWhileSignedIn(user, async () => collectEvents(change));
  return typeof changed === "string" ? changed : recorded(changed);
}

export async function changeDesignsOf<Result>(userId: string, change: Change<Result>): Promise<Result | "no-account"> {
  const changed = await transact(async () =>
    (await holdPerson(userId))
      ? collectEvents(async (events) => {
          await endLostDesigns(userId, events);
          return change(events);
        })
      : "no-account",
  );
  return typeof changed === "string" ? changed : recorded(changed);
}

export async function noteLostDesigns(): Promise<void> {
  const { rows } = await sql<{ userId: string }>`
    SELECT DISTINCT user_id AS "userId" FROM designs
    WHERE claim IS NOT NULL AND state = 'asking' AND lease_until <= clock_timestamp()
  `.execute(currentDatabase());
  await Promise.all(rows.map(async ({ userId }) => changeDesignsOf(userId, () => null)));
}

export async function endLostDesigns(userId: string, events: UsageEvent[]): Promise<void> {
  const isLost = sql<boolean>`design.user_id = ${userId} AND design.state = 'asking'
    AND design.lease_until <= clock_timestamp()`;
  await endDesigns(isLost, { state: "failed", problem: "interrupted" }, events);
}

async function collectEvents<Result>(change: Change<Result>): Promise<Changed<Result>> {
  const events: UsageEvent[] = [];
  return { result: await change(events), events };
}

function recorded<Result>({ result, events }: Changed<Result>): Result {
  recordUse(...events);
  return result;
}
