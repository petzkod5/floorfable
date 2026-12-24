import sharp from "sharp";
import { describe, expect, it } from "vitest";

import type { FableHouse } from "../../../lib/fable.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { SAMPLE_FLOORS, SAMPLE_ROOF } from "../../../lib/sample-house.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { open, read, readSample, save, settings, withId } from "../../../test/fables.ts";
import { goBackToVersion } from "../../../test/older-database.ts";
import { GET as getPicture } from "./[id]/picture/route.ts";
import { PUT as replaceFable } from "./[id]/route.ts";

tempAccounts();

type Headers = Record<string, string>;

const ADDRESS = "http://localhost/api/fables";
const main = itemAt(SAMPLE_FLOORS, 1);
const house: FableHouse = {
  name: main.name,
  storey: main.storey,
  roof: SAMPLE_ROOF,
  otherFloors: [itemAt(SAMPLE_FLOORS, 0), itemAt(SAMPLE_FLOORS, 2)].map(({ name, storey, raw, width, height }) => ({
    name,
    storey,
    plan: raw,
    arrangement: null,
    width,
    height,
  })),
};

async function dot(background: string) {
  const picture = await sharp({ create: { width: 20, height: 20, channels: 3, background } })
    .png()
    .toBuffer();
  return new Uint8Array(picture);
}

async function put(headers: Headers, id: string, pictures: Uint8Array<ArrayBuffer>[]) {
  const { raw, width, height } = main;
  const body = new FormData();
  const fields = { plan: raw, house, settings, width, height };
  body.set("title", "House");
  for (const [name, value] of Object.entries(fields)) {
    body.set(name, JSON.stringify(value));
  }
  for (const picture of pictures) {
    body.append("picture", new File([picture], "floor.png"));
  }
  return replaceFable(new Request(ADDRESS, { method: "PUT", body, headers }), withId(id));
}

async function pictureOf(headers: Headers, id: string, floor: number) {
  const response = await getPicture(new Request(`${ADDRESS}/${id}/picture?floor=${floor}`, { headers }), withId(id));
  return { status: response.status, bytes: new Uint8Array(await response.arrayBuffer()) };
}

describe("a Fable of a whole house", () => {
  it("keeps every floor, its picture and the roof", async () => {
    const person = await newUser("builder@example.com");
    const id = await save(person);
    const pictures = [await dot("#f00"), await dot("#0f0"), await dot("#00f")];
    const saved = await put(person, id, pictures);
    const kept = await Promise.all(pictures.map(async (_, floor) => pictureOf(person, id, floor)));

    expect(saved.status).toBe(200);
    await expect(open(person, id)).resolves.toMatchObject({ title: "House", plan: main.raw, house });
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
    const pictures = [await dot("#f00"), await dot("#0f0"), await dot("#00f")];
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
