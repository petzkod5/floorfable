import { sql } from "kysely";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { errorReplySchema } from "../../../lib/api-replies.ts";
import { currentDatabase } from "../../../server/current-database.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { change, open, post, save } from "../../../test/fables.ts";
import { fakeStorage } from "../../../test/fake-storage.ts";
import { pileUp } from "../../../test/overlap.ts";
import { idOf } from "../../../test/people.ts";
import { deletedFiles, keepPicture, openPicture, picturesOf, send, upload } from "../../../test/pictures.ts";

const storage = fakeStorage();
tempAccounts();

const MB = 1024 * 1024;
const picture = new Uint8Array(1000).fill(7);

async function errorIn(response: Response) {
  return errorReplySchema.parse(await response.json()).error;
}

describe("uploading a picture", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockReturnValue();
    storage.files.clear();
  });

  afterEach(() => {
    storage.problem = null;
    storage.whileStored = null;
    vi.restoreAllMocks();
  });

  it("saves the row with the key before the file, and answers with another id", async () => {
    const email = "uploader@example.com";
    const person = await newUser(email);
    const rowsBefore: object[] = [];
    storage.whileStored = async () => {
      rowsBefore.push(...(await picturesOf(email)));
    };
    const id = await upload(person, picture);
    const [[key, file]] = z.tuple([z.tuple([z.string(), z.instanceof(Buffer)])]).parse([...storage.files]);

    expect(key).not.toBe(id);
    expect(rowsBefore).toMatchObject([{ kind: "upload", key, is_stored: false }]);
    await expect(picturesOf(email)).resolves.toMatchObject([{ key, is_stored: true }]);
    expect(file).toStrictEqual(Buffer.from(picture));
  });

  it("refuses what is too large or doesn't have the length it says, and keeps nothing of it", async () => {
    const email = "liar@example.com";
    const person = await newUser(email);
    const responses = [
      await send(person, picture, null),
      await send(person, picture, 20 * MB + 1),
      await send(person, picture, 0),
      await send(person, picture, 999),
      await send(person, picture, 1001),
      await send({ ...person, "sec-fetch-site": "cross-site" }, picture, 1000),
      await send({}, picture, 1000),
    ];

    expect(responses.map(({ status }) => status)).toStrictEqual([411, 413, 400, 400, 400, 403, 401]);
    expect(storage.files.size).toBe(0);
    await expect(picturesOf(email)).resolves.toStrictEqual([]);
    await expect(deletedFiles()).resolves.toHaveLength(2);
  });

  it("stops at 1 GB in use, also with several at once, but still saves and gives back what failed", async () => {
    const person = await newUser("collector@example.com");
    const fullShelf = await keepPicture("collector@example.com", 1024 * MB - 12 * MB);
    await save(person, { picture: { id: fullShelf } });
    storage.problem = "forgets";
    const failed = await Promise.all([1, 2].map(async () => send(person, picture, 1000)));
    storage.problem = null;
    const together = await pileUp(
      sql`LOCK TABLE pictures IN SHARE MODE`,
      Array.from({ length: 5 }, () => async () => send(person, picture, 1000)),
    );
    const refused = together.filter(({ status }) => status === 409);
    const words = await Promise.all(refused.map(async (response) => errorIn(response)));

    expect(failed.map(({ status }) => status)).toStrictEqual([503, 503]);
    expect(refused).toHaveLength(3);
    expect(words[0]).toContain("Delete one");
    await expect(post(person, { picture: { id: fullShelf } })).resolves.toMatchObject({ status: 201 });
  });

  it("stops at 2 GB of pictures that nothing uses any more, and says when there is room again", async () => {
    const person = await newUser("undecided@example.com");
    await keepPicture("undecided@example.com", 1024 * MB);
    const accepted = await send(person, picture, 1000);
    await keepPicture("undecided@example.com", 1024 * MB - 6 * MB);
    const refused = await send(person, picture, 1000);

    expect([accepted.status, refused.status]).toStrictEqual([201, 409]);
    await expect(errorIn(refused)).resolves.toContain("after a week");
  });

  it("notes the file of a person who is deleted while it arrives", async () => {
    const email = "leaving@example.com";
    const person = await newUser(email);
    const userId = await idOf(email);
    storage.whileStored = async () => {
      await currentDatabase().deleteFrom("users").where("id", "=", userId).execute();
    };
    const response = await send(person, picture, 1000);
    const [key] = storage.files.keys();

    expect(response.status).toBe(404);
    await expect(deletedFiles()).resolves.toContain(key);
  });

  it("is refused while the storage is full or away, but Fables still open and can be saved", async () => {
    const person = await newUser("patient@example.com");
    const kept = await keepPicture("patient@example.com", 1000);
    const id = await save(person, { picture: { id: kept } });
    storage.problem = "full";
    const full = await send(person, picture, 1000);
    storage.problem = "away";
    const away = [await send(person, picture, 1000), await openPicture(person, kept)];
    const changed = await change(person, id, { title: "Changed" });
    const duplicated = await post(person, { picture: { id: kept } });

    expect([full, ...away].map(({ status }) => status)).toStrictEqual([503, 503, 503]);
    expect([changed.status, duplicated.status]).toStrictEqual([200, 201]);
    await expect(open(person, id)).resolves.toMatchObject({ title: "Changed", picture: { id: kept } });
    await expect(picturesOf("patient@example.com")).resolves.toHaveLength(1);
  });
});
