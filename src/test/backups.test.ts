import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET as readBackup } from "../app/api/admin/backup/route.ts";
import { backUp } from "../server/backup/back-up.ts";
import { checkBackup, fetchBackup } from "../server/backup/fetch-backup.ts";
import { cookieFrom, signIn } from "./accounts.ts";
import {
  backedUp,
  backUpNow,
  DUMP,
  dumpNow,
  fileOf,
  saveHome,
  tempBackups,
  useClassicKeys,
  useNewKeys,
} from "./backups.ts";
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
    await expect(shownInAdmin()).resolves.toMatchObject({ last: { problem: null } });

    await letTimePass("37 hours");
    await signInAgain();

    await expect(shownInAdmin()).resolves.toMatchObject({ last: { problem: "too-old" } });
  });

  it("isn't good, and leaves no list, if the dump doesn't arrive whole", async () => {
    await saveHome(me, 310);
    await backUpNow(temp.folder, "1 day");
    const before = await shownInAdmin();
    storage.problem = "cuts-off";

    await expect(backUpNow(temp.folder)).rejects.toThrow("didn't arrive whole");

    expect(backedUp(storage, "/pictures.json")).toHaveLength(1);
    await expect(shownInAdmin()).resolves.toStrictEqual(before);
  });

  it("leaves no dump on the server when a setting is missing", async () => {
    vi.stubEnv("BACKUP_PUBLIC_KEY", "");

    await expect(backUpNow(temp.folder)).rejects.toThrow("BACKUP_PUBLIC_KEY isn't set");
    await expect(readdir(temp.folder)).resolves.toStrictEqual([]);
  });

  it("goes after 14 days, and a picture once no kept list has it", async () => {
    const first = await saveHome(me, 310);
    await backUpNow(temp.folder, "15 days");
    await remove(me, first.fable);
    const second = await saveHome(me, 320);
    await backUpNow(temp.folder, "13 days");
    await remove(me, second.fable);
    const third = await saveHome(me, 330);
    await backUpNow(temp.folder, "1 day");

    expect(backedUp(storage, "/backups/")).toHaveLength(6);

    await backUpNow(temp.folder);
    const kept = backedUp(storage, "/pictures/").map((name) => path.basename(name));

    expect(kept.toSorted()).toStrictEqual([second.key, third.key].toSorted());
    expect(backedUp(storage, "/backups/")).toHaveLength(6);
  });

  it("from the future is marked, replaced by the next one, and only restored by its time", async () => {
    await saveHome(me, 310);
    await backUpNow(temp.folder, "-30 days");

    await expect(shownInAdmin()).resolves.toMatchObject({ last: { problem: "in-the-future" } });
    await expect(fetchBackup(temp.folder, null)).rejects.toThrow("no such backup");

    await backUpNow(temp.folder);
    const { takenAt } = await fetchBackup(temp.folder, null);

    expect(takenAt.getTime()).toBeLessThanOrEqual(Date.now());
    await expect(shownInAdmin()).resolves.toMatchObject({ last: { problem: null } });
  });

  it("still works with keys made before they were post-quantum", async () => {
    const { key } = await saveHome(me, 310);
    useClassicKeys();
    await backUpNow(temp.folder);

    await expect(checkBackup(null)).resolves.toMatchObject({ pictures: [{ key }] });
  });

  it("can be checked on a server in use, without bringing back what people deleted", async () => {
    const { key } = await saveHome(me, 310);
    await backUpNow(temp.folder);
    storage.files.delete(key);
    const before = [...storage.files];

    await expect(checkBackup(null)).resolves.toMatchObject({ pictures: [{ key }] });
    expect([...storage.files]).toStrictEqual(before);
    await expect(readdir(temp.folder)).resolves.toStrictEqual([]);

    const [dump = ""] = backedUp(storage, "/floorfable.dump");
    storage.files.set(dump, fileOf(storage, dump).subarray(0, -1));

    await expect(checkBackup(null)).rejects.toThrow("invalid tag");

    const [copy = ""] = backedUp(storage, key);
    storage.files.delete(copy);

    await expect(checkBackup(null)).rejects.toThrow("missing or damaged");
  });

  it("brings back the dump and every picture that isn't damaged, and can't be read without the key", async () => {
    const { key } = await saveHome(me, 310);
    const damaged = await saveHome(me, 320);
    const swapped = await saveHome(me, 330);
    const original = fileOf(storage, key);
    await backUpNow(temp.folder);
    const kept = backedUp(storage, "").map((name) => fileOf(storage, name).toString("latin1"));

    expect(kept).toHaveLength(5);
    expect(kept.join("")).not.toMatch(/address|IHDR/u);

    const [copy = ""] = backedUp(storage, damaged.key);
    const [good = "", other = ""] = [key, swapped.key].flatMap((name) => backedUp(storage, name));
    storage.files.set(other, fileOf(storage, good));
    const [list = ""] = backedUp(storage, "/pictures.json");
    const size = fileOf(storage, swapped.key).byteLength;
    const claimed = fileOf(storage, list).toString().replace(`"size":${size}`, `"size":${original.byteLength}`);
    storage.files.set(list, Buffer.from(claimed));
    storage.files.set(copy, fileOf(storage, copy).subarray(1));
    storage.files.delete(key);
    storage.files.delete(damaged.key);
    storage.files.delete(swapped.key);
    await dumpNow(temp.folder);

    await expect(fetchBackup(temp.folder, null)).resolves.toMatchObject({ listed: 3, fetched: 1 });
    await expect(backUp(temp.folder)).rejects.toThrow("no new dump");

    const dump = await readFile(path.join(temp.folder, "floorfable.dump"));

    expect([fileOf(storage, key).equals(original), dump.equals(DUMP)]).toStrictEqual([true, true]);
    expect([damaged, swapped].map((home) => storage.files.has(home.key))).toStrictEqual([false, false]);

    await useNewKeys();

    await expect(fetchBackup(temp.folder, null)).rejects.toThrow("no such backup");
  });
});
