import { describe, expect, it } from "vitest";

import { addCall, openPeople } from "../../../../test/costs.ts";
import { willSay } from "../../../../test/fake-claude.ts";
import { doubtfulRoom, noPlan, oneRoom } from "../../../../test/one-room.ts";
import { BOSS, idOf, newAdmin, offerPeople, remove } from "../../../../test/people.ts";
import { MY_EMAIL, tempReaders } from "../../../../test/readers.ts";
import { startHome, uploadDrawings } from "../../../../test/readings.ts";
import { loseWorker, work } from "../../../../test/worker.ts";

const { claude, me } = tempReaders();
offerPeople();

async function costOfReader() {
  const { people } = await openPeople();
  const reader = people.find(({ email }) => email === MY_EMAIL);
  return [reader?.costs.thisMonth.dollars.toFixed(5), reader?.costs.thisMonth.withoutPrice];
}

describe("what each person's readings cost", () => {
  it("has second looks and useless or refused answers, nothing for an answer used again, and unknown prices", async () => {
    const pictures = await uploadDrawings(me, 310);
    const read = async (again = false) => {
      await startHome(me, pictures, { again });
      await work();
      return claude.requests.length;
    };
    willSay(claude, doubtfulRoom, oneRoom);
    const lookedTwice = await read();
    const usedAgain = await read();
    const costOfOne = await costOfReader();
    claude.whileAsked = null;
    claude.reply = { text: JSON.stringify(noPlan) };
    await read(true);
    claude.reply = { stop: "refusal" };
    await read(true);
    claude.reply = { status: 529, error: { type: "overloaded_error", message: "Overloaded" } };
    const whileAsked: unknown[] = [];
    claude.whileAsked = async () => {
      whileAsked.push(await costOfReader());
      await loseWorker();
      whileAsked.push(await costOfReader());
    };
    const calls = await read(true);

    expect([lookedTwice, usedAgain, calls]).toStrictEqual([2, 2, 5]);
    expect(costOfOne).toStrictEqual(["0.00088", 0]);
    expect(whileAsked).toStrictEqual([
      ["0.00176", 0],
      ["0.00176", 1],
    ]);
    await expect(costOfReader()).resolves.toStrictEqual(["0.00176", 1]);
  });

  it("goes by the month in UTC, and keeps what deleted accounts cost in the total, without a name", async () => {
    const gone = "gone@example.com";
    await newAdmin(gone);
    const { month } = await openPeople();
    const now = new Date();
    await addCall(BOSS, month, { dollars: 1 });
    await addCall(BOSS, month - 1, { dollars: 2 });
    await addCall(BOSS, Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1) - 1, { dollars: 4 });
    await addCall(gone, month, { dollars: 8 });
    await addCall(gone, month, {});
    await addCall(gone, month - 1, { dollars: 16 });
    const id = await idOf(gone);
    await remove(id, gone);
    const reply = await openPeople();
    const ofBoss = reply.people.find(({ email }) => email === BOSS)?.costs;

    expect(month).toBe(Date.UTC(now.getUTCFullYear(), now.getUTCMonth()));
    expect(ofBoss).toStrictEqual({
      thisMonth: { dollars: 1, withoutPrice: 0 },
      lastMonth: { dollars: 2, withoutPrice: 0 },
    });
    expect(reply.costs).toStrictEqual({
      everyone: { thisMonth: { dollars: 9, withoutPrice: 1 }, lastMonth: { dollars: 18, withoutPrice: 0 } },
      deleted: { thisMonth: { dollars: 8, withoutPrice: 1 }, lastMonth: { dollars: 16, withoutPrice: 0 } },
    });
    expect(JSON.stringify(reply)).not.toContain(gone);
    expect(JSON.stringify(reply)).not.toContain(id);
  });
});
