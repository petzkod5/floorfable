import { readFile } from "node:fs/promises";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { GET as readBackup } from "../app/api/admin/backup/route.ts";
import { backUp } from "../server/backup/back-up.ts";
import { fetchBackup } from "../server/backup/fetch-backup.ts";
import { cookieFrom, signIn } from "./accounts.ts";
import { backedUp, backUpNow, DUMP, fileOf, saveHome, tempBackups, useNewKeys } from "./backups.ts";
import { letTimePass } from "./cleaning.ts";
import { remove } from "./fables.ts";
import { BOSS, boss, offerPeople } from "./people.ts";
import { MY_EMAIL, tempReaders } from "./readers.ts";

const { storage, me } = tempReaders();
offerPeople();
const temp = tempBackups(storage);

async function signInAgain(): Promise<void> {
  Object.assign(me, { cookie: cookieFrom(await signIn({ email: MY_EMAIL })) });
  Object.assign(boss, { cookie: cookieFrom(await signIn({ email: BOSS })) });
}

async function shownInAdmin(): Promise<unknown> {
  const response = await readBackup(new Request("http://localhost/api/admin/backup", { headers: boss }));
  return response.json();
}

describe("a backup", () => {
  beforeEach(signInAgain);

  it("isn't good while a picture is missing or short, and Admin says when the last good one was", async () => {
    const { key } = await saveHome(me, 310);
    const picture = fileOf(storage, key);
    storage.files.delete(key);

    await expect(backUpNow(temp.folder)).rejects.toThrow(key);

    storage.files.set(key, picture.subarray(1));

    await expect(backUpNow(temp.folder)).rejects.toThrow(key);
    await expect(backUp(temp.folder)).rejects.toThrow("no new dump");
    expect(backedUp(storage, "")).toStrictEqual([]);
    await expect(shownInAdmin()).resolves.toStrictEqual({ last: null });

    storage.files.set(key, picture);
    await backUpNow(temp.folder);
    const [copy = ""] = backedUp(storage, "/pictures/");
    storage.files.set(copy, Buffer.from("cut off"));
    await backUpNow(temp.folder);

    expect(fileOf(storage, copy).byteLength).toBeGreaterThan(picture.byteLength);
    await expect(shownInAdmin()).resolves.toMatchObject({ last: { isTooOld: false } });

    await letTimePass("37 hours");
    await signInAgain();

    await expect(shownInAdmin()).resolves.toMatchObject({ last: { isTooOld: true } });
  });

  it("goes after 14 days, and a picture once no kept list has it", async () => {
    const first = await saveHome(me, 310);
    await backUpNow(temp.folder, "15 days");
    await remove(me, first.fable);
    const second = await saveHome(me, 320);
    await backUpNow(temp.folder, "13 days");
    await remove(me, second.fable);
    const third = await saveHome(me, 330);
    await backUpNow(temp.folder);
    const kept = backedUp(storage, "/pictures/").map((name) => path.basename(name));

    expect(kept.toSorted()).toStrictEqual([second.key, third.key].toSorted());
    expect(backedUp(storage, "/backups/")).toHaveLength(4);
  });

  it("brings back the dump and every picture that isn't damaged, and can't be read without the key", async () => {
    const { key } = await saveHome(me, 310);
    const damaged = await saveHome(me, 320);
    const original = fileOf(storage, key);
    await backUpNow(temp.folder);
    const kept = backedUp(storage, "").map((name) => fileOf(storage, name).toString("latin1"));

    expect(kept).toHaveLength(4);
    expect(kept.join("")).not.toMatch(/address|IHDR/u);

    const [copy = ""] = backedUp(storage, damaged.key);
    storage.files.set(copy, fileOf(storage, copy).subarray(1));
    storage.files.delete(key);
    storage.files.delete(damaged.key);
    await fetchBackup(temp.folder, null);
    const dump = await readFile(path.join(temp.folder, "floorfable.dump"));

    expect([fileOf(storage, key).equals(original), dump.equals(DUMP)]).toStrictEqual([true, true]);
    expect(storage.files.has(damaged.key)).toBe(false);

    await useNewKeys();

    await expect(fetchBackup(temp.folder, null)).rejects.toThrow("no such backup");
  });
});
