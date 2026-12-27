import { describe, expect, it } from "vitest";

import type { UsagePeriod } from "../../../../lib/usage.ts";
import { newUser, tempAccounts } from "../../../../test/accounts.ts";
import { addCall, askUsage, openPeople, setLeftOut, understandUsage } from "../../../../test/costs.ts";
import { BOSS, idOf, offerPeople, remove } from "../../../../test/people.ts";

tempAccounts();
offerPeople();

const RESIDENT = "resident@example.com";
const PARTNER = "partner@example.com";
const GONE = "gone@example.com";
const PEOPLE = [BOSS, RESIDENT, PARTNER, GONE];
const DAY = 86_400_000;

async function sumOfUsage(period: UsagePeriod, leavesOutAdmins: boolean) {
  const { costs } = understandUsage(await askUsage(period, leavesOutAdmins));
  const { shown, leftOut } = costs;
  return { dollars: shown.dollars + leftOut.dollars, withoutPrice: shown.withoutPrice + leftOut.withoutPrice };
}

async function spend(): Promise<void> {
  const { month } = await openPeople();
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
  ]);
}

describe("the dollars on the page about use", () => {
  it("are all that People has, also those not shown, and belong to nobody", async () => {
    await Promise.all([RESIDENT, PARTNER, GONE].map(async (email) => newUser(email)));
    const ids = await Promise.all(PEOPLE.map(async (email) => idOf(email)));
    await spend();
    await setLeftOut(await idOf(PARTNER), true);
    await remove(await idOf(GONE), GONE);
    const { costs } = await openPeople();
    const reply = await askUsage("this-month");
    const usage = understandUsage(reply);
    const withoutAdmins = understandUsage(await askUsage("this-month", true));
    const ofPartner = { dollars: 2, calls: 2, failed: 1, cancelled: 0, underWay: 0, withoutPrice: 1 };

    expect(usage.costs).toMatchObject({
      shown: { dollars: 5, calls: 4, failed: 0, cancelled: 1, underWay: 1, withoutPrice: 1 },
      leftOut: ofPartner,
      forPlans: { calls: 0 },
    });
    expect(withoutAdmins.costs.leftOut).toStrictEqual({ ...ofPartner, dollars: 3, calls: 3 });
    await expect(sumOfUsage("this-month", true)).resolves.toStrictEqual(costs.everyone.thisMonth);
    await expect(sumOfUsage("last-month", false)).resolves.toStrictEqual(costs.everyone.lastMonth);
    expect([...PEOPLE, ...ids].filter((who) => reply.includes(who))).toStrictEqual([]);
  });
});
