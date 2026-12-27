import { beforeEach, describe, expect, it } from "vitest";

import { prepareRestored } from "../server/backup/prepare-restored.ts";
import { currentDatabase } from "../server/current-database.ts";
import { cookieFrom, signIn } from "./accounts.ts";
import { backUpNow, saveHome, tempBackups } from "./backups.ts";
import { change } from "./fables.ts";
import { willSay } from "./fake-claude.ts";
import { doubtfulRoom, oneRoom } from "./one-room.ts";
import { picturesOf } from "./pictures.ts";
import { MY_EMAIL, tempReaders } from "./readers.ts";
import { endsOf, startHome, startSearch, tasksOf, uploadDrawings, waitingHomes } from "./readings.ts";
import { askNext, prepareAll, prepareNext, stopWhileAsking, work } from "./worker.ts";

const { claude, storage, me } = tempReaders();
const temp = tempBackups(storage);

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
    await stopWhileAsking(claude);
    const search = await startSearch(me, await uploadDrawings(me, 340));
    const prepared = await startHome(me, await uploadDrawings(me, 350));
    await prepareNext();
    const pictures = await picturesOf(MY_EMAIL);
    const [lost = ""] = pictures.map((picture) => picture.key).toReversed();
    const waiting = await startHome(me, await uploadDrawings(me, 360));
    const asked = claude.requests.length;

    await expect(prepareRestored()).rejects.toThrow("signed in");

    await currentDatabase().deleteFrom("sessions").execute();
    storage.files.delete(key);
    storage.files.delete(lost);

    const missing = await prepareRestored();

    expect(new Map(missing.map((one) => [one.key, one.usedIn]))).toStrictEqual(
      new Map([
        [key, `Fable ${fable}`],
        [lost, `reading ${prepared}`],
      ]),
    );

    Object.assign(me, { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) });
    await work();
    const kept = await picturesOf(MY_EMAIL);
    const homes = await waitingHomes(me);
    const triable = homes.filter(({ tasks }) => tasks.some(({ canTryAgain }) => canTryAgain));
    const ends = await endsOf(home, search, prepared, waiting);

    expect(claude.requests).toHaveLength(asked);
    await expect(tasksOf(me, home)).resolves.toStrictEqual(["done", "done", "interrupted"]);
    await expect(Promise.all([search, prepared, waiting].map(async (id) => tasksOf(me, id)))).resolves.toStrictEqual([
      ["interrupted"],
      ["interrupted"],
      ["interrupted"],
    ]);
    expect(ends.toSorted()).toStrictEqual([
      "done, first, interrupted, second look",
      "done, new",
      ...Array.from({ length: 4 }, () => "failed, interrupted"),
    ]);
    expect(triable.map(({ id }) => id)).toStrictEqual([home]);
    expect(kept.map(({ kind }) => kind)).toStrictEqual(Array.from({ length: 5 }, () => "prepared"));
    await expect(backUpNow(temp.folder)).resolves.toBeUndefined();
    await expect(change(me, fable, { title: "Without its picture" })).resolves.toMatchObject({ status: 200 });
  });

  it("is refused without any account, because then no dump was restored", async () => {
    await currentDatabase().deleteFrom("users").execute();

    await expect(prepareRestored()).rejects.toThrow("no account");
  });
});
