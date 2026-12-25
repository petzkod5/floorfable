import { describe, expect, it } from "vitest";

import { errorReplySchema } from "../../../lib/api-replies.ts";
import { savedFableReplySchema } from "../../../lib/fable.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { samplePlan } from "../../../lib/sample.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { arrangement, manyPlants } from "../../../test/arrangements.ts";
import { change, open, patch, post, save, settings } from "../../../test/fables.ts";
import { dot, house, put, threeDots } from "../../../test/houses.ts";
import { goBackToVersion, storedFables } from "../../../test/older-database.ts";

tempAccounts();

const paint = [{ x: 1.5, z: -2, part: "wall", storey: 1, color: "#24385e" }];
const newSave = (revision: number, title: string) => ({ revision, saveId: crypto.randomUUID(), changes: { title } });

async function reasonOf(response: Response) {
  const { reason } = errorReplySchema.parse(await response.json());
  return [response.status, reason];
}

async function revisionIn(response: Response) {
  return savedFableReplySchema.parse(await response.json()).revision;
}

describe("saving from an old revision", () => {
  it("changes nothing at all: not the plan, the pictures of the floors or the date", async () => {
    const person = await newUser("two-tabs@example.com");
    const id = await save(person);
    await put(person, id, await threeDots());
    const before = await storedFables();
    const old = { revision: 1, title: "Old" };
    const refused = [
      await patch(person, id, newSave(1, "Old")),
      await put(person, id, [await dot("#fff"), await dot("#eee"), await dot("#ddd")], old),
    ];

    await expect(Promise.all(refused.map(async (response) => reasonOf(response)))).resolves.toStrictEqual([
      [409, "outdated"],
      [409, "outdated"],
    ]);
    await expect(storedFables()).resolves.toStrictEqual(before);
  });

  it("lets only one of several saves win when they arrive together, and needs a revision", async () => {
    const person = await newUser("racer@example.com");
    const id = await save(person);
    const together = await Promise.all(["A", "B", "C"].map(async (title) => patch(person, id, newSave(1, title))));
    const unnumbered = await patch(person, id, { saveId: crypto.randomUUID(), changes: { title: "D" } });

    expect(together.map(({ status }) => status).toSorted((x, y) => x - y)).toStrictEqual([200, 409, 409]);
    expect(unnumbered.status).toBe(400);
    await expect(open(person, id)).resolves.toMatchObject({ revision: 2 });
  });

  it("recognizes a save whose reply was lost, and doesn't do it twice", async () => {
    const person = await newUser("lost-reply@example.com");
    const stamp = { id: crypto.randomUUID(), saveId: crypto.randomUUID() };
    const created = [await post(person, stamp), await post(person, stamp)];
    const change2 = newSave(1, "Changed");
    const changed = [await patch(person, stamp.id, change2), await patch(person, stamp.id, change2)];
    const revisions = await Promise.all([...created, ...changed].map(async (response) => revisionIn(response)));

    expect(revisions).toStrictEqual([1, 1, 2, 2]);

    await patch(person, stamp.id, newSave(2, "By another tab"));

    await expect(reasonOf(await patch(person, stamp.id, change2))).resolves.toStrictEqual([409, "outdated"]);
    await expect(open(person, stamp.id)).resolves.toMatchObject({ title: "By another tab", revision: 3 });
  });
});

describe("saving one part of a house", () => {
  it("changes the furniture of one floor, the roof or a plan, and leaves the rest", async () => {
    const person = await newUser("upstairs@example.com");
    const id = await save(person);
    await put(person, id, await threeDots(), { settings: { ...settings, paint } });
    const { floorPictures } = await storedFables();
    const roof = { shape: "hip", pitch: 4, ridge: null };
    const floors = [
      { storey: 1, arrangement },
      { storey: 0, plan: samplePlan },
    ];
    const unknown = await change(person, id, { title: "Lost", floors: [{ storey: 5, arrangement }] });

    await change(person, id, { roof, floors });

    const [basement, upstairs] = house.otherFloors;

    expect(unknown.status).toBe(400);
    await expect(open(person, id)).resolves.toMatchObject({
      title: "House",
      plan: samplePlan,
      arrangement: null,
      settings: { paint },
      house: { ...house, roof, otherFloors: [basement, { ...upstairs, arrangement }] },
    });
    await expect(storedFables()).resolves.toMatchObject({ floorPictures });
  });
});

describe("a database from before Fables had revisions", () => {
  it("keeps every byte, and saves from the first revision on", async () => {
    const person = await newUser("before-revisions@example.com");
    const id = await save(person, { arrangement: manyPlants(3) });
    await save(person, { title: "Étage 🏠" });
    await put(person, id, await threeDots(), { arrangement, settings: { ...settings, paint } });
    const { floorPictures } = await storedFables();
    const older = await goBackToVersion(5);
    const upgraded = await storedFables();

    expect(itemAt(older, 0)).not.toHaveProperty("revision");
    expect(upgraded.fables).toStrictEqual(older.map((row) => ({ ...row, revision: 1, last_save: null })));
    expect(upgraded.floorPictures).toStrictEqual(floorPictures);

    const saved = await patch(person, id, newSave(1, "Changed"));

    await expect(saved.json()).resolves.toStrictEqual({ id, revision: 2 });
  });
});
