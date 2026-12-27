import { beforeEach, describe, expect, it } from "vitest";

import { prepareRestored } from "../server/backup/prepare-restored.ts";
import { currentDatabase } from "../server/current-database.ts";
import { cookieFrom, signIn } from "./accounts.ts";
import { saveHome } from "./backups.ts";
import { willSay } from "./fake-claude.ts";
import { doubtfulRoom, oneRoom } from "./one-room.ts";
import { picturesOf } from "./pictures.ts";
import { MY_EMAIL, tempReaders } from "./readers.ts";
import { startHome, startSearch, tasksOf, uploadDrawings } from "./readings.ts";
import { askNext, prepareAll, prepareNext, work } from "./worker.ts";

const { claude, storage, me } = tempReaders();

async function askWithoutSecondLook(): Promise<void> {
  const stop = new AbortController();
  stop.abort();
  await askNext(stop.signal);
}

describe("a restored database", () => {
  beforeEach(async () => {
    Object.assign(me, { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) });
  });

  it("keeps finished floors and usable first answers, asks Claude nothing and names lost pictures", async () => {
    const { fable, key } = await saveHome(me, 300);
    willSay(claude, oneRoom, doubtfulRoom);
    const home = await startHome(me, await uploadDrawings(me, 310, 320, 330));
    await prepareAll();
    await askNext();
    await askWithoutSecondLook();
    const search = await startSearch(me, await uploadDrawings(me, 340));
    const prepared = await startHome(me, await uploadDrawings(me, 350));
    await prepareNext();
    const waiting = await startHome(me, await uploadDrawings(me, 360));
    const asked = claude.requests.length;

    await expect(prepareRestored()).rejects.toThrow("signed in");

    await currentDatabase().deleteFrom("sessions").execute();
    storage.files.delete(key);

    await expect(prepareRestored()).resolves.toMatchObject([{ key, usedIn: `Fable ${fable}` }]);

    Object.assign(me, { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) });
    await work();
    const pictures = await picturesOf(MY_EMAIL);

    expect(claude.requests).toHaveLength(asked);
    await expect(tasksOf(me, home)).resolves.toStrictEqual(["done", "done", "interrupted"]);
    await expect(Promise.all([search, prepared, waiting].map(async (id) => tasksOf(me, id)))).resolves.toStrictEqual([
      ["interrupted"],
      ["interrupted"],
      ["interrupted"],
    ]);
    expect(pictures.map(({ kind }) => kind)).toStrictEqual(Array.from({ length: 5 }, () => "prepared"));
  });
});
