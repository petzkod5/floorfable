import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { itemAt } from "../../../../lib/item-at.ts";
import { currentDatabase } from "../../../../server/current-database.ts";
import { newUser, tempAccounts } from "../../../../test/accounts.ts";
import { open, post, remove, save, storedFables } from "../../../../test/fables.ts";
import { fakeClaude } from "../../../../test/fake-claude.ts";
import { fakeStorage } from "../../../../test/fake-storage.ts";
import { house, put } from "../../../../test/houses.ts";
import { oneRoom } from "../../../../test/one-room.ts";
import {
  deletedFiles,
  keepPicture,
  openPicture,
  picturesOf,
  readPlanIn,
  readUpload,
  searchUploads,
  upload,
} from "../../../../test/pictures.ts";

const claude = fakeClaude();
const storage = fakeStorage();
tempAccounts();

async function photoTakenSideways() {
  const drawing = { create: { width: 400, height: 200, channels: 3 as const, background: "#000" } };
  const page = await sharp({ create: { width: 1200, height: 900, channels: 3, background: "#fff" } })
    .composite([{ input: drawing, left: 100, top: 600 }])
    .png()
    .toBuffer();
  const place = {
    GPSLatitudeRef: "N",
    GPSLatitude: "51/1 30/1 0/1",
    GPSLongitudeRef: "W",
    GPSLongitude: "0/1 7/1 0/1",
  };
  const photo = sharp(page)
    .rotate(270)
    .withExif({ IFD0: { Make: "Phone" }, IFD3: place });
  return new Uint8Array(await photo.withMetadata({ orientation: 6 }).jpeg().toBuffer());
}

async function markUnused(id: string) {
  const longAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  await currentDatabase().updateTable("pictures").set({ unused_since: longAgo }).where("id", "=", id).execute();
}

describe("the picture that is kept of a floor", () => {
  beforeEach(() => {
    claude.reply = { text: JSON.stringify(oneRoom) };
    storage.files.clear();
    storage.whileOpened = null;
  });

  it("is upright, without blank borders, place or camera, and takes the place of the upload", async () => {
    const email = "photographer@example.com";
    const person = await newUser(email);
    const photo = await photoTakenSideways();
    const before = await sharp(photo).metadata();
    const uploaded = await upload(person, photo);
    const [uploadedKey] = storage.files.keys();
    const { picture } = await readPlanIn(person, uploaded);
    const kept = await openPicture(person, picture.id);
    const bytes = Buffer.from(await kept.arrayBuffer());
    const after = await sharp(bytes).metadata();

    expect(before.exif?.toString("latin1")).toContain("Phone");
    expect(after).toMatchObject({ width: 416, height: 216 });
    expect([after.exif, after.orientation, after.icc, after.xmp]).toStrictEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(Object.fromEntries(kept.headers)).toStrictEqual({
      "cache-control": "private, no-store",
      "content-security-policy": "default-src 'none'; sandbox",
      "content-type": "image/png",
      "x-content-type-options": "nosniff",
    });
    await expect(picturesOf(email)).resolves.toMatchObject([{ kind: "prepared", is_stored: true }]);
    await expect(deletedFiles()).resolves.toContain(uploadedKey);
  });

  it("is read again, or after a lost reply, without another upload or another picture", async () => {
    const person = await newUser("rereader@example.com");
    const uploaded = await upload(person, await photoTakenSideways());
    const first = await readPlanIn(person, uploaded);
    const replies = [
      await readPlanIn(person, uploaded),
      await readPlanIn(person, first.picture.id),
      await readPlanIn(person, first.picture.id, { again: true }),
    ];

    expect(replies.map(({ picture }) => picture)).toStrictEqual([first.picture, first.picture, first.picture]);
    expect(claude.requests).toHaveLength(2);
    expect(storage.files.size).toBe(2);
  });

  it("is prepared once, however many readings ask for it at the same moment", async () => {
    const email = "impatient@example.com";
    const person = await newUser(email);
    const uploaded = await upload(person, await photoTakenSideways());
    const spellings = [uploaded, uploaded.toUpperCase(), uploaded.replace(/[a-f]/u, (letter) => letter.toUpperCase())];
    const replies = await Promise.all([...spellings, ...spellings].map(async (id) => readPlanIn(person, id)));

    expect(new Set(replies.map(({ picture }) => picture.id)).size).toBe(1);
    await expect(picturesOf(email)).resolves.toMatchObject([{ kind: "prepared", is_stored: true }]);
  });

  it("holds up nobody else while one person's files hang, nor that person once they leave", async () => {
    const [person, other] = [await newUser("stuck@example.com"), await newUser("behind@example.com")];
    const photo = await photoTakenSideways();
    const theirs = await upload(other, photo);
    const last = await upload(person, photo);
    const many = await Promise.all(Array.from({ length: 5 }, async () => upload(person, photo)));
    const { promise: forever } = Promise.withResolvers<null>();
    const files = await picturesOf("stuck@example.com");
    const hanging = new Map(files.map(({ key }) => [key, forever]));
    const waitForFile = vi.fn<(key: string) => Promise<unknown>>(async (key) => hanging.get(key));
    storage.whileOpened = waitForFile;
    const visit = new AbortController();
    const stuck = many.map(async (id) => readUpload(person, id, { signal: visit.signal }));
    await vi.waitFor(() => expect(waitForFile).toHaveBeenCalledWith(expect.any(String)));
    const next = readUpload(person, last);
    const quickest = await Promise.race([...stuck, next, readUpload(other, theirs)]);
    const leftAt = performance.now();
    hanging.clear();
    visit.abort();
    const answers = await Promise.all([next, ...stuck]);

    expect([quickest, ...answers].map(({ status }) => status)).toStrictEqual([200, 200, 499, 499, 499, 499, 499]);
    expect(performance.now() - leftAt).toBeLessThan(5000);
  });

  it("can't be seen, read, searched or used by anybody else", async () => {
    const [owner, stranger] = [await newUser("owner@example.com"), await newUser("stranger@example.com")];
    const kept = await keepPicture("owner@example.com", 1000);
    const uploaded = await upload(owner, await photoTakenSideways());
    const mine = await save(stranger);
    const before = await storedFables();
    const refused = [
      await openPicture(stranger, kept),
      await readUpload(stranger, kept),
      await readUpload(stranger, uploaded),
      await searchUploads(stranger, [uploaded]),
      await post(stranger, { picture: { id: kept } }),
      await put(stranger, mine, { picture: { id: kept } }),
      await openPicture({}, kept),
    ];

    expect(refused.map(({ status }) => status)).toStrictEqual([404, 404, 404, 404, 409, 409, 401]);
    await expect(storedFables()).resolves.toStrictEqual(before);
    await expect(picturesOf("owner@example.com")).resolves.toHaveLength(2);
    expect(claude.requests).toHaveLength(0);
  });

  it("isn't an upload, one that never arrived, or one that is gone", async () => {
    const person = await newUser("too-early@example.com");
    const uploaded = await upload(person, await photoTakenSideways());
    const unstored = await keepPicture("too-early@example.com", 1000, false);
    const responses = await Promise.all(
      [uploaded, unstored, crypto.randomUUID()].map(async (id) => post(person, { picture: { id } })),
    );

    expect(responses.map(({ status }) => status)).toStrictEqual([409, 409, 409]);
    await expect(openPicture(person, uploaded)).resolves.toMatchObject({ status: 404 });
    await expect(openPicture(person, "not-an-id")).resolves.toMatchObject({ status: 404 });
  });
});

describe("a picture that nothing uses any more", () => {
  it("loses its mark in the save that uses it again, unless that save is refused", async () => {
    const person = await newUser("undoes@example.com");
    const kept = await keepPicture("undoes@example.com", 1000);
    const id = await save(person);
    await markUnused(kept);
    const other = [{ ...itemAt(house.otherFloors, 0), picture: { id: crypto.randomUUID() } }];
    const refused = await put(person, id, { picture: { id: kept }, house: { ...house, otherFloors: other } });
    const [stillMarked] = await picturesOf("undoes@example.com");
    const saved = await put(person, id, { picture: { id: kept } });

    expect(refused.status).toBe(409);
    expect(stillMarked?.unused_since).toBeInstanceOf(Date);
    expect(saved.status).toBe(200);
    await expect(picturesOf("undoes@example.com")).resolves.toMatchObject([{ unused_since: null }]);
  });

  it("stays when a Fable goes, for its duplicate and for saving it again, and goes with the account", async () => {
    const email = "deletes@example.com";
    const person = await newUser(email);
    const kept = await keepPicture(email, 1000);
    const original = await save(person, { picture: { id: kept } });
    const duplicate = await save(person, { picture: { id: kept } });
    await remove(person, original);

    await expect(open(person, duplicate)).resolves.toMatchObject({ picture: { id: kept } });

    await remove(person, duplicate);

    await expect(post(person, { picture: { id: kept } })).resolves.toMatchObject({ status: 201 });

    const rows = await picturesOf(email);
    await currentDatabase().deleteFrom("users").where("email", "=", email).execute();

    expect(rows).toHaveLength(1);
    await expect(picturesOf(email)).resolves.toStrictEqual([]);
    await expect(deletedFiles()).resolves.toContain(rows[0]?.key);
  });
});
