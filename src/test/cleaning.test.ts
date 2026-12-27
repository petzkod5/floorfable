import { beforeEach, describe, expect, it } from "vitest";

import { itemAt } from "../lib/item-at.ts";
import { currentDatabase } from "../server/current-database.ts";
import { cookieFrom, newUser, signIn } from "./accounts.ts";
import { cleanAfter, letTimePass, problemsWhileCleaning } from "./cleaning.ts";
import { remove as removeFable, save } from "./fables.ts";
import { boss, BOSS, idOf, offerPeople, remove as removeAccount } from "./people.ts";
import { picturesOf, upload } from "./pictures.ts";
import { MY_EMAIL, tempReaders } from "./readers.ts";
import { cancel, look, openAnswer, planOf, startHome, startSearch, tasksOf, uploadDrawings } from "./readings.ts";
import { prepareAll, readPicture, work } from "./worker.ts";

type Counted = "readings" | "questions" | "answers" | "claude_calls" | "pictures" | "deleted_files";

const { claude, storage, me } = tempReaders();
offerPeople();

async function cleanAndReturn(time: string): Promise<void> {
  await cleanAfter(time);
  Object.assign(me, { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) });
}

async function countRows(...tables: Counted[]): Promise<number[]> {
  return Promise.all(
    tables.map(async (table) => {
      const rows = await currentDatabase().selectFrom(table).selectAll().execute();
      return rows.length;
    }),
  );
}

async function filesLeftADayLater(): Promise<number[]> {
  await cleanAfter("25 hours");
  return [storage.files.size, ...(await countRows("pictures", "deleted_files"))];
}

describe("the clean-up", () => {
  beforeEach(async () => {
    storage.files.clear();
    await currentDatabase().deleteFrom("deleted_files").execute();
    Object.assign(me, { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) });
    Object.assign(boss, { cookie: cookieFrom(await signIn({ email: BOSS })) });
  });

  it("ends a reading after 30 days, forgets it 30 days later, and keeps its answer while a home waits with it", async () => {
    const pictures = await uploadDrawings(me, 310);
    const first = await startHome(me, pictures);
    await work();
    await cleanAndReturn("20 days");
    const second = await startHome(me, pictures);
    await work();
    await cleanAndReturn("11 days");
    const { plan } = await planOf(me, second);
    const ended = await look(me, first);
    await cleanAndReturn("20 days");
    const endedToo = await openAnswer(me, second);

    expect([plan.walls.length, ended.status, endedToo.status, claude.requests.length]).toStrictEqual([4, 410, 404, 1]);
    await expect(countRows("questions", "answers", "claude_calls", "pictures")).resolves.toStrictEqual([0, 0, 1, 1]);

    await cleanAndReturn("11 days");
    const forgotten = await look(me, first);

    expect(forgotten.status).toBe(404);
    await expect(filesLeftADayLater()).resolves.toStrictEqual([0, 0, 0]);
    await expect(countRows("claude_calls")).resolves.toStrictEqual([1]);
  });

  it("keeps uploads while they're waited for, and a day after a floor failed or if nobody used them", async () => {
    await startSearch(me, await uploadDrawings(me, 340));
    await cleanAndReturn("2 days");
    claude.reply = { text: "no answer" };
    await work();
    const searched = await picturesOf(MY_EMAIL);
    const [failing = "", cancelled = ""] = await uploadDrawings(me, 310, 320);
    await cancel(me, await startHome(me, [cancelled]));
    const failed = await startHome(me, [failing]);
    storage.whileOpened = async () => {
      storage.problem = await Promise.resolve("away" as const);
    };
    await prepareAll();
    storage.problem = "forgets";
    await upload(me, new Uint8Array([1])).catch(() => null);
    storage.problem = null;
    await cleanAndReturn("23 hours");
    const early = await picturesOf(MY_EMAIL);
    await cleanAndReturn("2 hours");

    expect(claude.requests).toHaveLength(1);
    expect([searched.length, early.length]).toStrictEqual([0, 2]);
    await expect(tasksOf(me, failed)).resolves.toStrictEqual(["interrupted"]);
    await expect(filesLeftADayLater()).resolves.toStrictEqual([0, 0, 0]);
  });

  it("ends what is read for a Fable with the Fable, and deletes its picture and every file", async () => {
    const { picture } = await readPicture(me, itemAt(await uploadDrawings(me, 310), 0));
    const fable = await save(me, { picture: { id: picture.id } });
    const forIt = await startHome(me, await uploadDrawings(me, 320), { fable });
    const other = await startHome(me, await uploadDrawings(me, 330));
    await cleanAndReturn("40 days");
    const inUse = await picturesOf(MY_EMAIL);
    await removeFable(me, fable);
    const ended = await look(me, forIt);

    expect([inUse.map(({ kind }) => kind), ended.status]).toStrictEqual([["prepared", "upload", "upload"], 410]);
    await expect(tasksOf(me, other)).resolves.toStrictEqual(["waiting"]);

    await work();
    await cleanAfter("1 hour");
    await cleanAfter("8 days");

    await expect(filesLeftADayLater()).resolves.toStrictEqual([0, 0, 0]);
  });

  it("leaves only the price of an account, and its files for a day", async () => {
    const email = "leaves@example.com";
    const leaver = await newUser(email);
    const { picture } = await readPicture(leaver, itemAt(await uploadDrawings(leaver, 310, 320), 0));
    await save(leaver, { picture: { id: picture.id } });
    await removeAccount(await idOf(email), email);
    const left = await countRows("readings", "questions", "answers", "claude_calls", "pictures");
    await cleanAfter("23 hours");

    expect(left).toStrictEqual([0, 0, 0, 1, 0]);
    expect(storage.files.size).toBe(3);

    await letTimePass("25 hours");
    storage.problem = "away";
    const problems = await problemsWhileCleaning();
    storage.problem = null;

    expect(problems).toHaveLength(1);
    await expect(countRows("deleted_files")).resolves.toStrictEqual([3]);
    await expect(filesLeftADayLater()).resolves.toStrictEqual([0, 0, 0]);
  });
});
