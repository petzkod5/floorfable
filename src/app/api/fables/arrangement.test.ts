import { describe, expect, it } from "vitest";

import { MAX_PIECES } from "../../../lib/arrangement.ts";
import { OWNER_HEADER } from "../../../lib/fable.ts";
import { samplePlan } from "../../../lib/sample.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { arrangement, bookcase, manyPlants, sofa } from "../../../test/arrangements.ts";
import { change, open, post, save, titles } from "../../../test/fables.ts";
import { goBackToVersion } from "../../../test/older-database.ts";

tempAccounts();

const moved = { version: 1, pieces: [{ ...sofa, at: { x: 1, z: 2 } }] };
const badArrangements: [string, unknown][] = [
  ["more than 500 pieces", manyPlants(MAX_PIECES + 1)],
  ["an unknown version", { ...arrangement, version: 2 }],
  ["an unknown type of furniture", { version: 1, pieces: [{ ...sofa, type: "throne" }] }],
  ["a piece without a place", { version: 1, pieces: [{ ...sofa, at: undefined }] }],
  ["a piece placed by nobody known", { version: 1, pieces: [{ ...sofa, placedBy: "ghost" }] }],
  ["a product without a size", { version: 1, pieces: [{ ...bookcase, size: undefined }] }],
  ["a product of no width", { version: 1, pieces: [{ ...bookcase, size: { width: 0, depth: 1, height: 1 } }] }],
  ["two pieces with one id", { version: 1, pieces: [sofa, { ...bookcase, id: sofa.id }] }],
  ["no pieces at all", { version: 1 }],
  ["words", "furnished"],
];

describe("keeping the furniture in a Fable", () => {
  it("brings back every piece as it was saved", async () => {
    const person = await newUser("furnisher@example.com");
    const id = await save(person, { arrangement });

    await expect(open(person, id)).resolves.toMatchObject({ arrangement });
  });

  it("has room for 500 pieces, or for none", async () => {
    const person = await newUser("collector@example.com");
    const full = manyPlants(MAX_PIECES);
    const empty = manyPlants(0);
    const ids = [await save(person, { arrangement: full }), await save(person, { arrangement: empty })];
    const opened = await Promise.all(ids.map(async (id) => open(person, id)));

    expect(opened.map((fable) => fable.arrangement)).toStrictEqual([full, empty]);
  });

  it("has none unless someone saves one", async () => {
    const person = await newUser("untouched@example.com");
    const ids = [await save(person), await save(person, { arrangement: null })];
    const opened = await Promise.all(ids.map(async (id) => open(person, id)));

    expect(opened.map((fable) => fable.arrangement)).toStrictEqual([null, null]);
  });

  it("keeps it when a change leaves it out, and clears it when a change says null", async () => {
    const person = await newUser("mover@example.com");
    const id = await save(person, { arrangement });

    await change(person, id, { title: "Renamed" });

    await expect(open(person, id)).resolves.toMatchObject({ title: "Renamed", arrangement });

    await change(person, id, { arrangement: moved });

    await expect(open(person, id)).resolves.toMatchObject({ title: "Renamed", arrangement: moved });

    await change(person, id, { arrangement: null });

    await expect(open(person, id)).resolves.toMatchObject({ title: "Renamed", arrangement: null });
  });

  it("leaves the original alone when a copy changes", async () => {
    const person = await newUser("copier@example.com");
    const original = await save(person, { arrangement });
    const { title, plan, settings, arrangement: copied } = await open(person, original);
    const copy = await save(person, { title, plan, settings, arrangement: copied });

    await expect(open(person, copy)).resolves.toMatchObject({ arrangement });

    await change(person, copy, { arrangement: moved });

    await expect(open(person, copy)).resolves.toMatchObject({ arrangement: moved });
    await expect(open(person, original)).resolves.toMatchObject({ arrangement });
  });
});

describe("arrangements that can't be saved", () => {
  it.each(badArrangements)("refuses %s", async (name, bad) => {
    const person = await newUser(`${name.replaceAll(/\W/gu, "-")}@example.com`);
    const refused = await post(person, { title: "New", arrangement: bad });
    const id = await save(person, { arrangement });
    const unchanged = await change(person, id, { title: "Changed", arrangement: bad });

    expect([refused.status, unchanged.status]).toStrictEqual([400, 400]);
    await expect(titles(person)).resolves.toStrictEqual(["Flat"]);
    await expect(open(person, id)).resolves.toMatchObject({ arrangement });
  });

  it("lets nobody else change them", async () => {
    const ann = await newUser("ann-furnished@example.com");
    const bob = await newUser("bob-furnished@example.com");
    const id = await save(ann, { arrangement });
    const byBob = await change(bob, id, { arrangement: null });
    const forSomeoneElse = await change({ ...ann, [OWNER_HEADER]: "someone else" }, id, { arrangement: null });

    expect([byBob.status, forSomeoneElse.status]).toStrictEqual([404, 401]);
    await expect(byBob.text()).resolves.not.toContain("sofa");
    await expect(open(ann, id)).resolves.toMatchObject({ arrangement });
  });
});

describe("Fables from before furniture was kept", () => {
  it("open as they were, and can hold an arrangement from then on", async () => {
    const person = await newUser("early@example.com");
    const id = await save(person, { title: "Old flat" });
    const before = await open(person, id);
    await goBackToVersion(3);

    await expect(open(person, id)).resolves.toStrictEqual(before);
    expect(before).toMatchObject({ title: "Old flat", plan: samplePlan, arrangement: null });

    await change(person, id, { arrangement });

    await expect(open(person, id)).resolves.toMatchObject({ arrangement });
  });
});
