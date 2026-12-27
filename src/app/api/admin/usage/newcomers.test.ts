import { sql } from "kysely";
import { describe, expect, it } from "vitest";

import { currentDatabase } from "../../../../server/current-database.ts";
import { askUsage, understandUsage } from "../../../../test/costs.ts";
import { change, post } from "../../../../test/fables.ts";
import { oneRoom } from "../../../../test/one-room.ts";
import { offerPeople } from "../../../../test/people.ts";
import { MY_EMAIL, tempReaders } from "../../../../test/readers.ts";
import { homeOf, planOf, start, tryAgain, uploadDrawings } from "../../../../test/readings.ts";
import { savedUses } from "../../../../test/usage.ts";
import { work } from "../../../../test/worker.ts";

const { claude, me } = tempReaders();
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

describe("how far new people get", () => {
  it("goes from joining to coming back, and judges a floor by its last try", async () => {
    await sql`UPDATE users SET "createdAt" = now() - interval '8 days', last_seen_at = NULL
      WHERE email = ${MY_EMAIL}`.execute(currentDatabase());
    await sql`INSERT INTO usage_events (at, name, details) VALUES (now() - interval '9 days', 'visited', '{}')`.execute(
      currentDatabase(),
    );
    const fable = crypto.randomUUID();
    await readAtSecondTry(fable);
    await change(me, fable, { title: "Changed" });
    await savedUses();
    const { newcomers, readings, costs, uses } = understandUsage(await askUsage("4-weeks"));
    const ended = uses.find(({ name }) => name === "reading-ended");

    expect(newcomers).toStrictEqual({ joined: 3, started: 1, gotFloor: 1, saved: 1, edited: 1, cameBack: 1 });
    expect(readings.ended).toMatchObject([{ kind: "floor", done: 1, failed: 0, cancelled: 0 }]);
    expect(readings.problems).toStrictEqual([]);
    expect(costs.homesRead).toBe(1);
    expect(ended?.total).toStrictEqual({ people: 1, times: 2 });
  });
});
