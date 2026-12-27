import { describe, expect, it } from "vitest";

import { currentDatabase } from "../../../server/current-database.ts";
import { cookieFrom, signIn } from "../../../test/accounts.ts";
import { willSay } from "../../../test/fake-claude.ts";
import { oneRoom } from "../../../test/one-room.ts";
import { idOf } from "../../../test/people.ts";
import { upload } from "../../../test/pictures.ts";
import { MY_EMAIL, tempReaders } from "../../../test/readers.ts";
import { endsOf, planOf, startHome, tasksOf, tryAgain, uploadDrawings, waitingHomes } from "../../../test/readings.ts";
import { askNext, loseWorker, prepareAll, prepareNext, work } from "../../../test/worker.ts";

const { claude, storage, me, other: stranger } = tempReaders();

const overloaded = { status: 529, error: { type: "overloaded_error", message: "Overloaded" } };
const FIRST = { position: 0, tryNumber: 1 };
const unusable = { ...oneRoom, outer_walls: [] };

async function startBusy(width: number, again = false): Promise<string> {
  const id = await startHome(me, await uploadDrawings(me, width), { again });
  claude.reply = overloaded;
  await work();
  claude.reply = { text: JSON.stringify(oneRoom) };
  claude.requests = [];
  return id;
}

async function loseWhileAsking(answer: object, again: boolean): Promise<string> {
  const id = await startHome(me, await uploadDrawings(me, 310), { again });
  await prepareAll();
  willSay(claude, answer);
  const say = claude.whileAsked;
  claude.whileAsked = async () => {
    await say?.();
    await loseWorker();
  };
  await askNext();
  claude.whileAsked = null;
  claude.reply = { text: JSON.stringify(oneRoom) };
  claude.requests = [];
  return id;
}

describe("trying a floor again", () => {
  it("asks once more after a double click, and only for the floor that failed", async () => {
    const id = await startBusy(310);
    const statuses = await Promise.all([tryAgain(me, id, FIRST), tryAgain(me, id, FIRST)]);
    await work();

    expect(statuses).toStrictEqual([200, 200]);
    await expect(tryAgain(me, id, FIRST)).resolves.toBe(200);
    await expect(tasksOf(me, id)).resolves.toStrictEqual(["done"]);
    expect(claude.requests).toHaveLength(1);
  });

  it("works from the upload if the worker disappeared while preparing", async () => {
    storage.whileStored = async () => loseWorker();
    const id = await startHome(me, await uploadDrawings(me, 310));
    await prepareNext();
    storage.whileStored = null;
    await tasksOf(me, id);
    await tryAgain(me, id, FIRST);
    await work();

    await expect(tasksOf(me, id)).resolves.toStrictEqual(["done"]);
  });

  it("belongs to the session that tried again", async () => {
    const id = await startHome(me, await uploadDrawings(me, 310));
    await prepareAll();
    await currentDatabase()
      .deleteFrom("sessions")
      .where("userId", "=", await idOf(MY_EMAIL))
      .execute();
    await work();
    Object.assign(me, { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) });

    await expect(tasksOf(me, id)).resolves.toStrictEqual(["signed-out"]);

    await tryAgain(me, id, FIRST);
    await work();

    await expect(tasksOf(me, id)).resolves.toStrictEqual(["done"]);
  });

  it.each([
    ["is free if a useful answer arrived late", oneRoom, 0, "done, late"],
    ["asks anew if no home can be built from the late answer", unusable, 1, "done, new"],
  ])("%s, also for a plan that is read again", async (_, answer, calls, end) => {
    const id = await loseWhileAsking(answer, true);

    await expect(tasksOf(me, id)).resolves.toStrictEqual(["interrupted"]);

    await tryAgain(me, id, FIRST);
    await work();

    expect(claude.requests).toHaveLength(calls);
    await expect(endsOf(id)).resolves.toStrictEqual(["failed, interrupted", end]);
    await expect(planOf(me, id)).resolves.toMatchObject({ plan: { problem: null } });
  });

  it("is refused for a picture that can't be opened, for a fourth home, for somebody else, and from another website", async () => {
    const busy = await startBusy(310);
    const damaged = await startHome(me, [await upload(me, new TextEncoder().encode("hello"))]);
    await work();
    const pictures = await uploadDrawings(me, 320);
    const unfinished = [await startHome(me, pictures), await startHome(me, pictures), await startHome(me, pictures)];

    await expect(tryAgain(stranger, busy, FIRST)).resolves.toBe(404);
    await expect(tryAgain({ ...me, "sec-fetch-site": "cross-site" }, busy, FIRST)).resolves.toBe(403);
    await expect(tryAgain(me, busy, FIRST)).resolves.toBe(429);

    await tryAgain(me, damaged, FIRST);

    await expect(tasksOf(me, busy)).resolves.toStrictEqual(["busy"]);
    await expect(tasksOf(me, damaged)).resolves.toStrictEqual(["unreadable-picture"]);

    const homes = await waitingHomes(me);
    const triable = homes.filter(({ tasks }) => tasks.some(({ canTryAgain }) => canTryAgain)).map(({ id }) => id);

    expect(homes.map(({ id }) => id).toSorted()).toStrictEqual([busy, damaged, ...unfinished].toSorted());
    expect(triable).toStrictEqual([busy]);
  });
});
