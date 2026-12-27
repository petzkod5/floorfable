import { sql } from "kysely";
import { describe, expect, it, vi } from "vitest";

import { countOldUses } from "../../../../server/cleaning/old-uses.ts";
import { currentDatabase } from "../../../../server/current-database.ts";
import { newUser, tempAccounts } from "../../../../test/accounts.ts";
import { cleanNow } from "../../../../test/cleaning.ts";
import { askUsage, understandUsage } from "../../../../test/costs.ts";
import { BOSS, idOf, offerPeople, remove, setAdmin, setLeftOut } from "../../../../test/people.ts";
import { forgetUses } from "../../../../test/usage.ts";

tempAccounts();
offerPeople();

const RESIDENT = "resident@example.com";
const TESTER = "tester@example.com";
const GONE = "gone@example.com";
const DAY = 86_400_000;

async function findNewestOldDay(): Promise<number> {
  const { rows } = await sql<{ day: Date }>`
    SELECT max(day) AT TIME ZONE 'UTC' AS day
    FROM generate_series((now() AT TIME ZONE 'UTC')::date - 400, now() AT TIME ZONE 'UTC', '1 day') AS day
    WHERE day + interval '13 months' <= now() AT TIME ZONE 'UTC'
  `.execute(currentDatabase());
  return rows[0]?.day.getTime() ?? 0;
}

async function visit(email: string, at: number): Promise<void> {
  const event = {
    at: new Date(at),
    user_id: await idOf(email),
    fable_id: null,
    name: "visited",
    details: "{}",
  } as const;
  await currentDatabase().insertInto("usage_events").values(event).execute();
}

async function countVisits(leavesOutAdmins: boolean) {
  const { uses, completeSince } = understandUsage(await askUsage("all", leavesOutAdmins));
  const visits = uses.find(({ name }) => name === "visited");
  return { completeSince, total: visits?.total, bySpan: visits?.bySpan.map(({ times }) => times) };
}

async function eventsLeft(): Promise<number[]> {
  const events = await currentDatabase().selectFrom("usage_events").select("at").orderBy("at").execute();
  return events.map(({ at }) => at.getTime());
}

describe("events from 13 months ago", () => {
  it("become counts by whole days, which the page adds up as before and which never change", async () => {
    await Promise.all([RESIDENT, TESTER, GONE].map(async (email) => newUser(email)));
    await setLeftOut(await idOf(TESTER), true);
    await currentDatabase().updateTable("users").set({ is_left_out: true }).where("email", "=", BOSS).execute();
    await forgetUses();
    const day = await findNewestOldDay();
    const atItsEnd = day + DAY - 1;
    await visit(RESIDENT, day - 1);
    await visit(RESIDENT, day);
    await Promise.all([BOSS, TESTER, GONE].map(async (email) => visit(email, atItsEnd)));
    await visit(RESIDENT, day + DAY);
    await remove(await idOf(GONE), GONE);
    const before = [await countVisits(false), await countVisits(true)];
    await countOldUses(vi.fn<() => Promise<boolean>>().mockResolvedValueOnce(true).mockResolvedValue(false));
    const leftHalfway = await eventsLeft();
    const halfway = [await countVisits(false), await countVisits(true)];
    await cleanNow();
    const after = [await countVisits(false), await countVisits(true)];

    expect(before.map(({ total }) => total)).toStrictEqual([
      { people: 2, times: 5 },
      { people: 1, times: 4 },
    ]);
    expect(leftHalfway).toStrictEqual([day, atItsEnd, atItsEnd, atItsEnd, day + DAY]);
    expect(halfway.map(({ bySpan }) => bySpan)).toStrictEqual(before.map(({ bySpan }) => bySpan));
    expect(after).toStrictEqual([
      { completeSince: day + DAY, total: { people: null, times: 5 }, bySpan: before[0]?.bySpan },
      { completeSince: day + DAY, total: { people: null, times: 4 }, bySpan: before[1]?.bySpan },
    ]);

    await setLeftOut(await idOf(TESTER), false);
    await setAdmin(await idOf(RESIDENT), true);
    await visit(TESTER, day);
    await countOldUses(vi.fn<() => Promise<boolean>>().mockResolvedValue(true));
    const later = [await countVisits(false), await countVisits(true)];

    expect(later.map(({ total }) => total?.times)).toStrictEqual([6, 4]);
    await expect(eventsLeft()).resolves.toStrictEqual([day + DAY]);
  });
});
