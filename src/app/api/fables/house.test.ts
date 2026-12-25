import { describe, expect, it } from "vitest";

import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { open, read, readSample, save, withId } from "../../../test/fables.ts";
import { dot, house, mainFloor, put, threeDots } from "../../../test/houses.ts";
import { goBackToVersion } from "../../../test/older-database.ts";
import { GET as getPicture } from "./[id]/picture/route.ts";

tempAccounts();

type Headers = Record<string, string>;

const ADDRESS = "http://localhost/api/fables";

async function pictureOf(headers: Headers, id: string, floor: number) {
  const response = await getPicture(new Request(`${ADDRESS}/${id}/picture?floor=${floor}`, { headers }), withId(id));
  return { status: response.status, bytes: new Uint8Array(await response.arrayBuffer()) };
}

describe("a Fable of a whole house", () => {
  it("keeps every floor, its picture and the roof", async () => {
    const person = await newUser("builder@example.com");
    const id = await save(person);
    const pictures = await threeDots();
    const saved = await put(person, id, pictures);
    const kept = await Promise.all(pictures.map(async (_, floor) => pictureOf(person, id, floor)));

    expect(saved.status).toBe(200);
    await expect(open(person, id)).resolves.toMatchObject({ title: "House", plan: mainFloor.raw, house });
    expect(kept.map(({ bytes }) => bytes)).toStrictEqual(pictures);
    await expect(pictureOf(person, id, 3)).resolves.toMatchObject({ status: 404 });
  });

  it("changes nothing when a floor has no picture", async () => {
    const person = await newUser("forgetful@example.com");
    const id = await save(person);
    const response = await put(person, id, [await dot("#f00")]);

    expect(response.status).toBe(400);
    await expect(open(person, id)).resolves.toMatchObject({ title: "Flat", house: null });
  });

  it("belongs to one person, each floor's picture too", async () => {
    const owner = await newUser("owner-of-house@example.com");
    const other = await newUser("neighbour@example.com");
    const id = await save(owner);
    const pictures = await threeDots();
    await put(owner, id, pictures);
    const taken = await put(other, id, pictures);

    expect(taken.status).toBe(404);
    await expect(pictureOf(other, id, 1)).resolves.toMatchObject({ status: 404 });
  });

  it("opens Fables saved before houses had floors", async () => {
    const person = await newUser("early@example.com");
    const id = await save(person);
    await goBackToVersion(3);

    await expect(open(person, id)).resolves.toMatchObject({ house: null });

    const response = await getPicture(read(person), withId(id));

    expect(new Uint8Array(await response.arrayBuffer())).toStrictEqual(await readSample());
  });
});
