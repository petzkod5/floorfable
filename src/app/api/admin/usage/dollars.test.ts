import { describe, expect, it } from "vitest";

import type { UsagePeriod, UsageReply } from "../../../../lib/usage.ts";
import { currentDatabase } from "../../../../server/current-database.ts";
import { newUser, tempAccounts } from "../../../../test/accounts.ts";
import { addCall, askUsage, openPeople, understandUsage } from "../../../../test/costs.ts";
import { BOSS, idOf, offerPeople, remove, setLeftOut } from "../../../../test/people.ts";

tempAccounts();
offerPeople();

const RESIDENT = "resident@example.com";
const PARTNER = "partner@example.com";
const GONE = "gone@example.com";
const PEOPLE = [BOSS, RESIDENT, PARTNER, GONE];
const DAY = 86_400_000;

function mondayInLastMonth(month: number): number {
  const first = new Date(month);
  first.setUTCMonth(first.getUTCMonth() - 1);
  return first.getTime() + (7 + ((8 - first.getUTCDay()) % 7)) * DAY;
}

function dollarsAround({ spans, costs }: UsageReply, monday: number): number[][] {
  const index = spans.findIndex(({ from }) => from === monday);
  return costs.parts.map(({ bySpan }) => bySpan.slice(index - 1, index + 1).map(({ dollars }) => dollars));
}

async function sumOfUsage(period: UsagePeriod, leavesOutAdmins: boolean) {
  const { costs } = understandUsage(await askUsage(period, leavesOutAdmins));
  const { shown, leftOut } = costs;
  return { dollars: shown.dollars + leftOut.dollars, withoutPrice: shown.withoutPrice + leftOut.withoutPrice };
}

async function spend(): Promise<number> {
  const { month } = await openPeople();
  const monday = mondayInLastMonth(month);
  const isCancelled = { outcome: "cancelled", ended_at: new Date(month) } as const;
  const isUnderWay = { claim: crypto.randomUUID(), lease_until: new Date(Date.now() + DAY) };
  await Promise.all([
    addCall(BOSS, month, { dollars: 1 }),
    addCall(BOSS, month - 1, { dollars: 8 }),
    addCall(RESIDENT, month, isUnderWay),
    addCall(PARTNER, month, { dollars: 2 }),
    addCall(PARTNER, month, {}),
    addCall(GONE, month, { dollars: 4 }),
    addCall(GONE, month, isCancelled),
    addCall(GONE, month - 1, { dollars: 16 }),
    addCall(RESIDENT, monday - 1, { dollars: 32 }),
    addCall(RESIDENT, monday, { dollars: 64 }),
  ]);
  return monday;
}

describe("the dollars on the page about use", () => {
  it("are all that People has, also those not shown, and belong to nobody", async () => {
    await Promise.all([RESIDENT, PARTNER, GONE].map(async (email) => newUser(email)));
    const ids = await Promise.all(PEOPLE.map(async (email) => idOf(email)));
    const monday = await spend();
    await currentDatabase().updateTable("users").set({ is_left_out: true }).where("email", "=", BOSS).execute();
    await setLeftOut(await idOf(PARTNER), true);
    await remove(await idOf(GONE), GONE);
    const { costs } = await openPeople();
    const reply = await askUsage("this-month");
    const usage = understandUsage(reply);
    const withoutAdmins = understandUsage(await askUsage("this-month", true));
    const lastMonth = understandUsage(await askUsage("last-month"));

    expect(usage.costs).toMatchObject({
      shown: { dollars: 5, calls: 4, failed: 0, cancelled: 1, underWay: 1, withoutPrice: 1 },
      forPlans: { calls: 0 },
    });
    expect(JSON.parse(reply)).toHaveProperty("costs.leftOut", { dollars: 2, withoutPrice: 1 });
    expect(withoutAdmins.costs.leftOut).toStrictEqual({ dollars: 3, withoutPrice: 1 });
    expect(dollarsAround(lastMonth, monday)).toStrictEqual([[32, 64]]);
    await expect(sumOfUsage("this-month", true)).resolves.toStrictEqual(costs.everyone.thisMonth);
    await expect(sumOfUsage("last-month", false)).resolves.toStrictEqual(costs.everyone.lastMonth);
    expect([...PEOPLE, ...ids].filter((who) => reply.includes(who))).toStrictEqual([]);
  });
});
