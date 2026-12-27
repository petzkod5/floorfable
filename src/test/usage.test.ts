import { sql } from "kysely";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { finishBackground } from "../server/background.ts";
import { currentDatabase } from "../server/current-database.ts";
import { newUser } from "./accounts.ts";
import { arrangement } from "./arrangements.ts";
import { change, open, patch, post, remove as removeFable, save, settings } from "./fables.ts";
import { doubtfulRoom, oneRoom } from "./one-room.ts";
import { idOf, offerPeople, remove } from "./people.ts";
import { MY_EMAIL, tempReaders } from "./readers.ts";
import {
  cancel,
  homeOf,
  planOf,
  start,
  startHome,
  startSearch,
  tasksOf,
  tryAgain,
  uploadDrawings,
} from "./readings.ts";
import { loseWorker, work } from "./worker.ts";

const { claude, me } = tempReaders();
offerPeople();

const overloaded = { status: 529, error: { type: "overloaded_error", message: "Overloaded" } };

async function events(...names: string[]) {
  await finishBackground();
  const rows = await currentDatabase().selectFrom("usage_events").selectAll().orderBy("id").execute();
  return rows.filter(({ name }) => names.length === 0 || names.includes(name));
}

async function endings() {
  const ended = await events("reading-ended");
  return ended.map(({ details }) => details);
}

function failSecondLook(): void {
  claude.reply = { text: JSON.stringify(doubtfulRoom) };
  claude.whileAsked = () => {
    if (claude.requests.length === 2) {
      claude.reply = overloaded;
    }
  };
}

function forgetEvents(): void {
  beforeEach(async () => {
    await finishBackground();
    await currentDatabase().deleteFrom("usage_events").execute();
  });
}

forgetEvents();

describe("what a person does", () => {
  it("is written once, also if it's sent again after a lost reply", async () => {
    const reading = homeOf(await uploadDrawings(me, 310, 320));
    await start(me, reading);
    await start(me, reading);
    await work();
    await finishBackground();
    const taken = [0, 1].map((position) => ({ reading: reading.id, position }));
    const { picture } = await planOf(me, reading.id);
    const stamp = { id: reading.fable, saveId: crypto.randomUUID(), taken, picture: { id: picture.id } };
    const rename = { revision: 1, saveId: crypto.randomUUID(), changes: { title: "Villa Rosa" } };
    await post(me, stamp);
    await post(me, stamp);
    await patch(me, stamp.id, rename);
    await patch(me, stamp.id, rename);
    await open(me, stamp.id);
    await open(me, stamp.id);
    const written = await events();
    const [userId, fable] = [await idOf(MY_EMAIL), stamp.id];
    const ended = { reading: reading.id, kind: "floor", result: "done", reason: null, answer: "new" };

    expect(written.map(({ name, user_id: by, fable_id: about }) => [name, by, about])).toStrictEqual([
      ["reading-started", userId, null],
      ["reading-ended", userId, null],
      ["reading-ended", userId, null],
      ["fable-saved", userId, fable],
      ["fable-edited", userId, fable],
      ["fable-opened", userId, fable],
    ]);
    expect(written.map(({ details }) => details)).toMatchObject([
      { reading: reading.id, kind: "home", floors: 2 },
      { ...ended, position: 0, neededSecondLook: false },
      { ...ended, position: 1, neededSecondLook: false },
      { from: "reading", floors: 1, readings: [reading.id] },
      { parts: ["name"], saves: 1, products: 0 },
      {},
    ]);
  });

  it("adds up the edits of a day, with the parts that really changed", async () => {
    const id = await save(me);
    const paint = [{ x: 1, z: 2, part: "wall", color: "#24385e" }];
    await change(me, id, { settings });
    await change(me, id, { settings: { ...settings, paint } });
    await change(me, id, { floors: [{ storey: 0, arrangement }] });

    await expect(events("fable-edited")).resolves.toMatchObject([
      { fable_id: id, details: { parts: ["furniture", "paint"], saves: 3, products: 1 } },
    ]);
  });
});

describe("how a reading ended", () => {
  it("says which answer was used, and why it wasn't a new one", async () => {
    failSecondLook();
    await startHome(me, await uploadDrawings(me, 310));
    await work();
    claude.whileAsked = null;
    claude.reply = { text: JSON.stringify(oneRoom) };
    await startHome(me, await uploadDrawings(me, 320));
    await work();
    await startHome(me, await uploadDrawings(me, 320));
    await work();
    await cancel(me, await startSearch(me, await uploadDrawings(me, 330)));
    claude.whileAsked = loseWorker;
    const lost = await startHome(me, await uploadDrawings(me, 340), { again: true });
    await work();
    await tasksOf(me, lost);
    await tryAgain(me, lost, { position: 0, tryNumber: 1 });

    await expect(endings()).resolves.toMatchObject([
      { kind: "floor", result: "done", reason: "busy", answer: "first", neededSecondLook: true },
      { kind: "floor", result: "done", reason: null, answer: "new", neededSecondLook: false },
      { kind: "floor", result: "done", reason: null, answer: "saved", neededSecondLook: false },
      { kind: "search", result: "cancelled", reason: null, answer: null },
      { kind: "again", result: "failed", reason: "interrupted", answer: null, neededSecondLook: false },
      { kind: "again", result: "done", reason: null, answer: "late", seconds: null },
    ]);
  });
});

describe("events that can't be written", () => {
  it("are left out, and everything else works", async () => {
    const error = vi.mocked(console.error);
    error.mockClear();
    await sql`ALTER TABLE usage_events RENAME TO elsewhere`.execute(currentDatabase());
    const id = await save(me);
    const changed = await change(me, id, { title: "Still saved" });
    const reading = await startHome(me, await uploadDrawings(me, 310));
    await work();
    await finishBackground();
    await sql`ALTER TABLE elsewhere RENAME TO usage_events`.execute(currentDatabase());

    expect(changed.status).toBe(200);
    await expect(tasksOf(me, reading)).resolves.toStrictEqual(["done"]);
    expect(error.mock.calls.flat().join("\n")).toContain('"usage_events" does not exist');
    await expect(events("fable-saved", "reading-ended")).resolves.toStrictEqual([]);
  });
});

describe("events of somebody who deletes", () => {
  it("stay without the ids of the Fables and of the account, however alike they become", async () => {
    const email = "leaves@example.com";
    const leaver = await newUser(email);
    const userId = await idOf(email);
    const ids = [await save(leaver), await save(leaver), await save(leaver)];
    await Array.fromAsync(ids, async (id) => {
      await open(leaver, id);
      await change(leaver, id, { title: "Alike" });
    });
    const [first = "", second = "", third = ""] = ids;
    await Promise.all([removeFable(leaver, first), removeFable(leaver, second)]);
    const withoutFables = await events();
    const { status } = await remove(userId, email);
    const left = await events();

    expect(status).toBe(204);
    expect(new Set(withoutFables.map(({ fable_id: about }) => about))).toStrictEqual(new Set([null, third]));
    expect(left).toHaveLength(11);
    expect(JSON.stringify(left)).not.toMatch(new RegExp([userId, ...ids, "Alike"].join("|"), "u"));
  });
});
