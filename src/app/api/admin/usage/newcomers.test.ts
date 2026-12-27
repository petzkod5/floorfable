import { sql } from "kysely";
import { describe, expect, it } from "vitest";

import type { TakenFloor } from "../../../../lib/fable.ts";
import { currentDatabase } from "../../../../server/current-database.ts";
import { askUsage, understandUsage } from "../../../../test/costs.ts";
import { change, post } from "../../../../test/fables.ts";
import { house, put } from "../../../../test/houses.ts";
import { oneRoom } from "../../../../test/one-room.ts";
import { offerPeople } from "../../../../test/people.ts";
import { MY_EMAIL, OTHER_EMAIL, tempReaders } from "../../../../test/readers.ts";
import { homeOf, planOf, start, tryAgain, uploadDrawings } from "../../../../test/readings.ts";
import { savedUses } from "../../../../test/usage.ts";
import { work } from "../../../../test/worker.ts";

const { claude, me, other } = tempReaders();
offerPeople();

async function readAtSecondTry(fable: string): Promise<void> {
  const home = homeOf(await uploadDrawings(me, 310), { fable });
  claude.reply = { status: 529, error: { type: "overloaded_error", message: "Overloaded" } };
  await start(me, home);
  await work();
  claude.reply = { text: JSON.stringify(oneRoom) };
  await tryAgain(me, home.id, { position: 0, tryNumber: 1 });
  await work();
  const { picture } = await planOf(me, home.id);
  await post(me, { id: fable, picture: { id: picture.id }, taken: [{ reading: home.id, position: 0 }] });
}

async function readFloor(fable: string, picture: string): Promise<TakenFloor[]> {
  const home = homeOf([picture], { fable });
  await start(other, home);
  await work();
  return [{ reading: home.id, position: 0 }];
}

async function pickFloorByFloor(): Promise<void> {
  const fable = crypto.randomUUID();
  const [first = "", second = ""] = await uploadDrawings(other, 320, 330);
  await post(other, { id: fable, taken: await readFloor(fable, first) });
  const taken = await readFloor(fable, second);
  await put(other, fable, { title: "Flat", house: { ...house, roof: null }, taken });
}

async function moveBack(name: string, days: number): Promise<void> {
  await sql`UPDATE usage_events SET at = at - ${days} * interval '1 day' WHERE name = ${name}`.execute(
    currentDatabase(),
  );
}

describe("how far new people get", () => {
  it("goes from joining to coming back, and judges a floor by its last try", async () => {
    await sql`UPDATE users SET "createdAt" = now() - interval '15 days', last_seen_at = NULL
      WHERE email IN (${MY_EMAIL}, ${OTHER_EMAIL})`.execute(currentDatabase());
    await sql`INSERT INTO usage_events (at, name, details) VALUES (now() - interval '16 days', 'visited', '{}')`.execute(
      currentDatabase(),
    );
    const fable = crypto.randomUUID();
    await readAtSecondTry(fable);
    await change(me, fable, { title: "Changed" });
    await pickFloorByFloor();
    await savedUses();
    const { newcomers: before } = understandUsage(await askUsage("4-weeks"));
    await moveBack("fable-edited", 8);
    const { newcomers, readings, costs, uses } = understandUsage(await askUsage("4-weeks"));
    const ended = uses.find(({ name }) => name === "reading-ended");

    const steps = { joined: 3, started: 2, gotFloor: 2, saved: 2, edited: 1 };

    expect(before).toStrictEqual({ ...steps, cameBack: 0 });
    expect(newcomers).toStrictEqual({ ...steps, cameBack: 1 });
    expect(readings.ended).toMatchObject([{ kind: "floor", done: 3, failed: 0, cancelled: 0 }]);
    expect(readings.problems).toStrictEqual([]);
    expect(costs.homesRead).toBe(2);
    expect(ended?.total).toStrictEqual({ people: 2, times: 4 });
  });
});
