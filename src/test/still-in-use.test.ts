import { sql } from "kysely";
import { beforeEach, describe, expect, it } from "vitest";

import { currentDatabase, leaveTransaction, transact } from "../server/current-database.ts";
import { cookieFrom, signIn } from "./accounts.ts";
import { cleanAfter, cleanNow, letTimePass } from "./cleaning.ts";
import { post, remove as removeFable, save } from "./fables.ts";
import { holdClaude } from "./fake-claude.ts";
import { idOf } from "./people.ts";
import { keepPicture, picturesOf } from "./pictures.ts";
import { MY_EMAIL, tempReaders } from "./readers.ts";
import { cancel, homeOf, look, planOf, start, startHome, uploadDrawings } from "./readings.ts";
import { askNext, prepareAll, takeAtOnce, work } from "./worker.ts";

const { claude, storage, me } = tempReaders();

async function countPictures(): Promise<number> {
  const pictures = await picturesOf(MY_EMAIL);
  return pictures.length;
}

async function endedReadings(): Promise<number> {
  const { rows } = await sql<{ count: number }>`
    SELECT count(*) AS count FROM readings WHERE ended_at IS NOT NULL
  `.execute(currentDatabase());
  return rows[0]?.count ?? 0;
}

describe("what is still in use", () => {
  beforeEach(async () => {
    await letTimePass("1 hour");
    Object.assign(me, { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) });
  });

  it("is a picture until 7 days after its last use, also if it's used again in between", async () => {
    const picture = await keepPicture(MY_EMAIL, 1000);
    const first = await save(me, { picture: { id: picture } });
    await cleanAfter("20 days");
    await removeFable(me, first);
    await cleanAfter("1 hour");
    await cleanAfter("167 hours");
    const second = await save(me, { picture: { id: picture } });
    await cleanAfter("2 hours");
    await removeFable(me, second);
    await cleanAfter("1 hour");
    await cleanAfter("167 hours");

    await expect(countPictures()).resolves.toBe(1);

    await cleanAfter("2 hours");

    await expect(countPictures()).resolves.toBe(0);
  });

  it.each([
    ["a save", async (picture: string) => post(me, { picture: { id: picture } })],
    ["a reading", async (picture: string) => start(me, homeOf([picture], { again: true }))],
  ])("is a picture that %s is just using again when it would go", async (_, use) => {
    const picture = await keepPicture(MY_EMAIL, 1000);
    await cleanAfter("1 hour");
    await letTimePass("8 days");
    await transact(async () => {
      const { status } = await use(picture);
      await leaveTransaction(cleanNow);

      expect(status).toBeLessThan(300);
    });

    await expect(countPictures()).resolves.toBe(1);

    await cleanAfter("1 hour");

    await expect(countPictures()).resolves.toBe(1);
  });

  it("isn't a picture that was read, once its floor was in a Fable that was deleted 7 days ago", async () => {
    storage.files.clear();
    const fable = crypto.randomUUID();
    const reading = await startHome(me, await uploadDrawings(me, 310), { fable });
    await work();
    const { picture } = await planOf(me, reading);
    await save(me, { id: fable, picture: { id: picture.id }, taken: [{ reading, position: 0 }] });
    await removeFable(me, fable);
    await cleanAfter("1 hour");

    await expect(countPictures()).resolves.toBe(1);

    await cleanAfter("8 days");

    await expect(countPictures()).resolves.toBe(0);

    await cleanAfter("25 hours");

    expect(storage.files.size).toBe(0);
  });

  it("is the place of a cancelled call until it has ended, and only so many ids of ended readings", async () => {
    const reading = await startHome(me, await uploadDrawings(me, 310));
    await prepareAll();
    const { isAsked, goOn } = holdClaude(claude);
    const asking = askNext();
    await isAsked;
    await cancel(me, reading);
    await sql`
      INSERT INTO readings (user_id, id, ended_at)
      SELECT ${await idOf(MY_EMAIL)}, gen_random_uuid(), now() - number * interval '1 second' FROM generate_series(1, 1200) AS number
    `.execute(currentDatabase());
    await cleanNow();
    await startHome(me, await uploadDrawings(me, 320));
    await prepareAll();

    await expect(takeAtOnce(1, 1)).resolves.toStrictEqual([]);
    await expect(endedReadings()).resolves.toBe(1000);
    await expect(look(me, reading)).resolves.toHaveProperty("status", 410);

    goOn();
    await asking;

    await expect(takeAtOnce(1, 1)).resolves.toHaveLength(1);
  });
});
