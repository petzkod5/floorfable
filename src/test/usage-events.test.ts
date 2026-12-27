import { sql } from "kysely";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { currentDatabase } from "../server/current-database.ts";
import { newUser } from "./accounts.ts";
import { arrangement } from "./arrangements.ts";
import { change, open, patch, post, remove as removeFable, save, settings } from "./fables.ts";
import { put } from "./houses.ts";
import { idOf, offerPeople, remove as removeAccount } from "./people.ts";
import type { Visitor } from "./people.ts";
import { MY_EMAIL, tempReaders } from "./readers.ts";
import { cancel, homeOf, planOf, start, startHome, uploadDrawings } from "./readings.ts";
import { forgetUses, savedUses } from "./usage.ts";
import { work } from "./worker.ts";

const { me } = tempReaders();
offerPeople();

async function forgetLastVisit(email: string): Promise<void> {
  await currentDatabase().updateTable("users").set({ last_seen_at: null }).where("email", "=", email).execute();
}

async function useMuch(email: string): Promise<{ person: Visitor; id: string; fables: string[] }> {
  const person = await newUser(email);
  const id = await idOf(email);
  await forgetLastVisit(email);
  const fables = [await save(person), await save(person)];
  await Promise.all(fables.map(async (fable) => change(person, fable, { title: "Edited" })));
  return { person, id, fables };
}

describe("what is recorded about use", () => {
  beforeEach(forgetUses);

  it("is there once for everything that happened, also when a request is repeated", async () => {
    await forgetLastVisit(MY_EMAIL);
    const fable = crypto.randomUUID();
    const home = homeOf(await uploadDrawings(me, 310, 320), { fable });
    await start(me, home);
    await start(me, home);
    await work();
    const { picture } = await planOf(me, home.id);
    await cancel(me, home.id);
    const taken = [{ reading: home.id, position: 0 }];
    const first = { id: fable, saveId: crypto.randomUUID(), picture: { id: picture.id }, taken };
    await post(me, first);
    await post(me, first);
    await forgetLastVisit(MY_EMAIL);
    await open(me, fable);
    await open(me, fable);
    const edit = { revision: 1, saveId: crypto.randomUUID(), changes: { floors: [{ storey: 0, arrangement }] } };
    await patch(me, fable, edit);
    await patch(me, fable, edit);
    await removeFable(me, fable);
    await removeFable(me, fable);
    const uses = await savedUses();
    const besidesEnds = uses.map(({ what }) => what).filter(({ name }) => name !== "reading-ended");

    expect(uses).toHaveLength(besidesEnds.length + 2);
    expect(besidesEnds).toStrictEqual([
      { name: "visited" },
      { name: "reading-started", reading: home.id, kind: "home", pagesOrFloors: 2 },
      { name: "fable-saved", from: "reading", floors: 1, readings: [home.id] },
      { name: "fable-opened" },
      { name: "fable-edited", changed: ["furniture"], saves: 1, products: 1 },
      { name: "fable-deleted" },
    ]);
  });

  it("has one row for the edits of a day, which counts every save and all they changed", async () => {
    const fable = await save(me);
    const paint = [{ x: 1, z: 2, part: "wall", color: "#24385e" }];
    const edits = [{ settings: { ...settings, paint } }, { title: "Renamed" }];
    const stamped = edits.map((changes, index) => ({ revision: index + 1, saveId: crypto.randomUUID(), changes }));
    await Array.fromAsync(stamped, async (edit) => patch(me, fable, edit));
    await put(me, fable);
    const today = await savedUses();
    await sql`UPDATE usage_events SET at = at - interval '1 day'`.execute(currentDatabase());
    await change(me, fable, { title: "The next day" });
    const both = await savedUses();

    expect(today.map(({ what }) => what)).toStrictEqual([
      { name: "fable-saved", from: "sample", floors: 1, readings: [] },
      { name: "fable-edited", changed: ["floors", "name", "paint", "roof"], saves: 3, products: 0 },
    ]);
    expect(both).toHaveLength(3);
    expect(both[2]?.what).toStrictEqual({ name: "fable-edited", changed: ["name"], saves: 1, products: 0 });
  });

  it("names the Fable that a reading is for, also when it's cancelled", async () => {
    const fable = await save(me);
    await cancel(me, await startHome(me, await uploadDrawings(me, 310), { fable, again: true }));
    const [, started, ended] = await savedUses();

    expect([started?.what, ended?.what]).toMatchObject([{ kind: "again" }, { kind: "again", result: "cancelled" }]);
    expect([started?.ids[1], ended?.ids[1]]).toStrictEqual([fable, fable]);
  });

  it("stops at 1,000 a day for each account, so that deleting one stays quick", async () => {
    await sql`
      INSERT INTO usage_events (at, user_id, name, details)
      SELECT clock_timestamp(), ${await idOf(MY_EMAIL)}, 'fable-deleted', '{}' FROM generate_series(1, 999)
    `.execute(currentDatabase());
    await save(me);
    await save(me);

    await expect(savedUses()).resolves.toHaveLength(1000);
  });

  it("stays without anybody's id when Fables and accounts are deleted, though some rows are equal then", async () => {
    const [first, second] = [await useMuch("first@example.com"), await useMuch("second@example.com")];
    const before = await savedUses();
    const deleted = [
      ...(await Array.fromAsync(first.fables, async (fable) => removeFable(first.person, fable))),
      await removeAccount(first.id, "first@example.com"),
      await removeAccount(second.id, "second@example.com"),
    ];
    const after = await savedUses();

    expect(before.filter(({ what }) => what.name === "fable-edited")).toHaveLength(4);
    expect(deleted.map(({ status }) => status)).toStrictEqual([204, 204, 204, 204]);
    expect(after).toHaveLength(before.length + first.fables.length);
    expect(after.flatMap(({ ids }) => ids).filter((id) => id !== null)).toStrictEqual([]);
  });

  it("never stops anybody: if it can't be saved, that's in the log and everything else works", async () => {
    await forgetLastVisit(MY_EMAIL);
    vi.mocked(console.error).mockClear();
    await sql`ALTER TABLE usage_events RENAME TO lost_events`.execute(currentDatabase());
    const reading = homeOf(await uploadDrawings(me, 310));
    const started = await start(me, reading);
    await work();
    const { plan } = await planOf(me, reading.id);
    const fable = await save(me);
    const changed = await change(me, fable, { title: "Changed" });
    const { title } = await open(me, fable);
    const deleted = await removeFable(me, fable);
    const seen = currentDatabase().selectFrom("users").select("last_seen_at").where("email", "=", MY_EMAIL);
    await vi.waitFor(async () =>
      expect(seen.executeTakeFirstOrThrow()).resolves.not.toHaveProperty("last_seen_at", null),
    );
    await vi.waitFor(() => expect(console.error).toHaveBeenCalledTimes(7));
    await sql`ALTER TABLE lost_events RENAME TO usage_events`.execute(currentDatabase());

    expect([started, changed, deleted].map(({ status }) => status)).toStrictEqual([200, 200, 204]);
    expect([plan.walls.length, title]).toStrictEqual([4, "Changed"]);
    await expect(savedUses()).resolves.toStrictEqual([]);
  });
});
