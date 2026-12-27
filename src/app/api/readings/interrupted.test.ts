import { describe, expect, it } from "vitest";

import { itemAt } from "../../../lib/item-at.ts";
import { currentDatabase } from "../../../server/current-database.ts";
import { saveSignIn } from "../../../server/settings.ts";
import { callAuth, cookieFrom, newUser, signIn } from "../../../test/accounts.ts";
import { willSay } from "../../../test/fake-claude.ts";
import { doubtfulRoom, oneRoom } from "../../../test/one-room.ts";
import { BOSS, boss, idOf, offerPeople, remove, setBlocked } from "../../../test/people.ts";
import { picturesOf } from "../../../test/pictures.ts";
import { MY_EMAIL, tempReaders } from "../../../test/readers.ts";
import { endsOf, planOf, startHome, tasksOf, uploadDrawings } from "../../../test/readings.ts";
import { askNext, loseWorker, prepareAll, prepareNext, takeAtOnce, work } from "../../../test/worker.ts";

const { claude, storage, me } = tempReaders();
offerPeople();

const overloaded = { status: 529, error: { type: "overloaded_error", message: "Overloaded" } };

async function startPrepared(width = 310, again = false): Promise<string> {
  const id = await startHome(me, await uploadDrawings(me, width), { again });
  await prepareAll();
  return id;
}

async function startMany(times: number): Promise<string[]> {
  return Promise.all(Array.from({ length: times }, async () => startPrepared()));
}

async function savedCalls(): Promise<object[]> {
  return currentDatabase()
    .selectFrom("claude_calls")
    .select(["user_id", "outcome", "input_tokens", "output_tokens"])
    .orderBy("asked_at")
    .execute();
}

function whileSecondLook(happens: () => Promise<void>): void {
  claude.reply = { text: JSON.stringify(doubtfulRoom) };
  claude.whileAsked = async () => {
    if (claude.requests.length === 2) {
      await happens();
    }
  };
}

describe("a second look that comes to nothing", () => {
  it("leaves the first answer, if a home can be built from it", async () => {
    whileSecondLook(async () => {
      claude.reply = await Promise.resolve(overloaded);
    });
    const id = await startPrepared();
    await work();
    const { plan } = await planOf(me, id);

    await expect(tasksOf(me, id)).resolves.toStrictEqual(["done"]);
    await expect(endsOf(id)).resolves.toStrictEqual(["done, first, busy, second look"]);
    expect(plan.openings[0]?.start).toStrictEqual({ x: 100, y: 150 });
    expect(claude.requests).toHaveLength(2);
  });

  it("is a problem if no home can be built from the first answer", async () => {
    willSay(claude, { ...oneRoom, outer_walls: [] });
    const id = await startPrepared();
    await work();

    await expect(tasksOf(me, id)).resolves.toStrictEqual(["unusable-plan"]);
    await expect(endsOf(id)).resolves.toStrictEqual(["failed, unusable-plan, second look"]);
    expect(claude.requests).toHaveLength(2);
  });

  it("doesn't take the place of a better first answer", async () => {
    willSay(claude, doubtfulRoom, { ...oneRoom, outer_walls: [] });
    const id = await startPrepared();
    await work();
    const { plan } = await planOf(me, id);

    expect(plan.walls).toHaveLength(4);
    await expect(endsOf(id)).resolves.toStrictEqual(["done, first, unusable-plan, second look"]);
  });
});

describe("somebody who may not be signed in any more", () => {
  it.each<[string, () => Promise<unknown>]>([
    ["signed out", async () => currentDatabase().deleteFrom("sessions").execute()],
    ["blocked", async () => setBlocked(await idOf(MY_EMAIL), true)],
    ["paused with everyone else", async () => saveSignIn("off")],
  ])("keeps a first answer, but has nothing more asked: %s", async (_, leave) => {
    const homes = [await startPrepared(310), await startPrepared(320)];
    claude.reply = { text: JSON.stringify(doubtfulRoom) };
    claude.whileAsked = async () => {
      await leave();
    };
    await work();
    await saveSignIn("on");
    Object.assign(boss, { cookie: cookieFrom(await signIn({ email: BOSS })) });
    await setBlocked(await idOf(MY_EMAIL), false);
    Object.assign(me, { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) });

    await expect(Promise.all(homes.map(async (id) => tasksOf(me, id)))).resolves.toStrictEqual([
      ["done"],
      ["signed-out"],
    ]);
    await expect(endsOf(...homes)).resolves.toStrictEqual([
      "done, first, signed-out, second look",
      "failed, signed-out",
    ]);
    expect(claude.requests).toHaveLength(1);
  });

  it("doesn't stop the same picture from being read for another session of theirs", async () => {
    const other = { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) };
    const theirs = await startHome(other, await uploadDrawings(other, 310));
    const mine = await startPrepared(310);
    await callAuth("/sign-out", {}, other);
    await work();

    await expect(tasksOf(me, theirs)).resolves.toStrictEqual(["signed-out"]);
    await expect(tasksOf(me, mine)).resolves.toStrictEqual(["done"]);
    expect(claude.requests).toHaveLength(1);
  });
});

describe("a worker that disappears", () => {
  it("leaves interrupted while preparing and while asking, for whoever looks, and nothing is asked again", async () => {
    storage.whileStored = async () => loseWorker();
    const preparing = await startHome(me, await uploadDrawings(me, 310));
    await prepareNext();
    storage.whileStored = null;
    const asking = await startPrepared(320);
    claude.whileAsked = async () => {
      await loseWorker();
      claude.reply = await Promise.resolve(overloaded);
    };
    await askNext();

    await expect(tasksOf(me, preparing)).resolves.toStrictEqual(["interrupted"]);
    await expect(tasksOf(me, asking)).resolves.toStrictEqual(["interrupted"]);
    await expect(endsOf(preparing, asking)).resolves.toStrictEqual(["failed, interrupted", "failed, interrupted"]);
    await expect(askNext()).resolves.toBe(false);
    await expect(picturesOf(MY_EMAIL)).resolves.toMatchObject([{ kind: "upload" }, { kind: "prepared" }]);
  });

  it("leaves the first answer if it was at the second look", async () => {
    whileSecondLook(loseWorker);
    const id = await startPrepared();
    await work();

    await expect(tasksOf(me, id)).resolves.toStrictEqual(["done"]);
    await expect(endsOf(id)).resolves.toStrictEqual(["done, first, interrupted, second look"]);
    await expect(savedCalls()).resolves.toHaveLength(2);
  });

  it.each([
    ["before", 0, 1],
    ["after", 1, 0],
  ])("has its late answer saved %s somebody tries again, who then gets it for free", async (_, early, late) => {
    const lost = await startPrepared(310, true);
    const next: string[] = [];
    claude.whileAsked = async () => {
      await loseWorker();
      next.push(...(await startMany(early)));
    };
    await askNext();
    next.push(...(await startMany(late)));
    await work();

    await expect(tasksOf(me, lost)).resolves.toStrictEqual(["interrupted"]);
    await expect(tasksOf(me, itemAt(next, 0))).resolves.toStrictEqual(["done"]);
    await expect(savedCalls()).resolves.toMatchObject([{ input_tokens: 10, output_tokens: 20 }]);
  });
});

describe("an account that is deleted while Claude reads", () => {
  it("leaves nothing but the price", async () => {
    const email = "leaves@example.com";
    const leaver = await newUser(email);
    await startHome(leaver, await uploadDrawings(leaver, 310, 320));
    await prepareAll();
    claude.whileAsked = async () => {
      await remove(await idOf(email), email);
    };
    await askNext();
    const left = await Promise.all(
      (["readings", "reading_tasks", "questions", "answers", "pictures"] as const).map(async (table) =>
        currentDatabase().selectFrom(table).selectAll().execute(),
      ),
    );

    expect(left.flat()).toStrictEqual([]);
    await expect(savedCalls()).resolves.toStrictEqual([
      { user_id: null, outcome: "answered", input_tokens: 10, output_tokens: 20 },
    ]);
  });

  it("leaves its place to nobody until the call has ended", async () => {
    const email = "leaves-too@example.com";
    const leaver = await newUser(email);
    await startHome(leaver, await uploadDrawings(leaver, 310));
    await startPrepared();
    const taken: object[] = [];
    claude.whileAsked = async () => {
      await remove(await idOf(email), email);
      taken.push(...(await takeAtOnce(1, 1)));
    };
    await askNext();

    expect(taken).toStrictEqual([]);
    await expect(takeAtOnce(1, 1)).resolves.toHaveLength(1);
  });
});
