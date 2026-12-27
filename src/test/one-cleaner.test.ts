import { describe, expect, it } from "vitest";

import { beginCleaning, endCleaning, isStillCleaning } from "../server/cleaning/cleaning-turn.ts";
import { tempAccounts } from "./accounts.ts";
import { letTimePass } from "./cleaning.ts";

tempAccounts();

async function beginAtOnce(): Promise<string[]> {
  const claims = await Promise.all(Array.from({ length: 5 }, async () => beginCleaning()));
  return claims.filter((claim) => claim !== null);
}

async function beginAfter(time: string): Promise<string[]> {
  await letTimePass(time);
  return beginAtOnce();
}

describe("several workers", () => {
  it("clean one at a time and once an hour, and one that was cut off changes nothing any more", async () => {
    const [first = "", ...others] = await beginAtOnce();
    await letTimePass("50 seconds");
    const isHeld = await isStillCleaning(first);
    const tooEarly = await beginAtOnce();
    await letTimePass("1 hour");
    const [second = "", ...late] = await beginAtOnce();

    expect([isHeld, others, tooEarly, late]).toStrictEqual([true, [], [], []]);
    await expect(isStillCleaning(first)).resolves.toBe(false);
    await expect(isStillCleaning(second)).resolves.toBe(true);
  });

  it("go on after a clock that ran ahead", async () => {
    const [ahead = ""] = await beginAfter("2 hours");
    await endCleaning(ahead);
    await letTimePass("-30 days");

    await expect(beginAtOnce()).resolves.toHaveLength(1);
  });
});
