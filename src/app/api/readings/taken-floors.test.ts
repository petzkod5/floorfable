import { describe, expect, it } from "vitest";

import { change, patch, post, revisionOf, save } from "../../../test/fables.ts";
import { put } from "../../../test/houses.ts";
import { oneRoom } from "../../../test/one-room.ts";
import { tempReaders } from "../../../test/readers.ts";
import { startHome, tryAgain, uploadDrawings, waitingHomes } from "../../../test/readings.ts";
import { work } from "../../../test/worker.ts";

const { claude, me, other: stranger } = tempReaders();

async function readTwoFloors(): Promise<{ id: string; fable: string }> {
  const fable = crypto.randomUUID();
  const id = await startHome(me, await uploadDrawings(me, 310, 320), { fable });
  await work();
  return { id, fable };
}

async function floorsLeft(): Promise<number[]> {
  const homes = await waitingHomes(me);
  return homes.flatMap(({ tasks }) => tasks.filter(({ isInFable }) => !isInFable).map(({ position }) => position));
}

describe("the floors that wait for a Fable", () => {
  it("are seen only by their person, until a save takes them", async () => {
    const { id, fable } = await readTwoFloors();

    await expect(waitingHomes(stranger)).resolves.toStrictEqual([]);
    await expect(waitingHomes(me)).resolves.toMatchObject([
      { id, fable, title: "Flat", again: false, tasks: [{ state: "done", name: "Floor 0" }, { state: "done" }] },
    ]);

    await save(stranger, { taken: [{ reading: id, position: 0 }] });

    await expect(floorsLeft()).resolves.toStrictEqual([0, 1]);

    await save(me, { id: fable, taken: [{ reading: id, position: 0 }] });

    await expect(floorsLeft()).resolves.toStrictEqual([1]);

    const taken = [{ reading: id, position: 1 }];
    const stamp = { revision: await revisionOf(fable), saveId: crypto.randomUUID() };
    await patch(me, fable, { ...stamp, taken, changes: { title: "Both" } });

    await expect(waitingHomes(me)).resolves.toStrictEqual([]);
  });

  it("stay if the save is refused, and a repeated save still counts", async () => {
    const { id, fable } = await readTwoFloors();
    const saveId = crypto.randomUUID();
    const taken = [{ reading: id, position: 0 }];
    await save(me, { id: fable });
    const second = await post(me, { id: fable, taken });
    const gonePicture = await post(me, { picture: { id: crypto.randomUUID() }, taken });
    await change(me, fable, { title: "Newer" });
    const outdated = await patch(me, fable, { revision: 1, saveId, taken, changes: { title: "Older" } });
    const outdatedWhole = await put(me, fable, { revision: 1, taken });

    expect([second, gonePicture, outdated, outdatedWhole].map(({ status }) => status)).toStrictEqual([
      409, 409, 409, 409,
    ]);
    await expect(floorsLeft()).resolves.toStrictEqual([0, 1]);

    const good = { revision: 2, saveId, taken, changes: { title: "Mine" } };
    const first = await patch(me, fable, good);
    const repeated = await patch(me, fable, good);

    expect([first.status, repeated.status]).toStrictEqual([200, 200]);
    await expect(floorsLeft()).resolves.toStrictEqual([1]);

    await put(me, fable, { taken: [{ reading: id, position: 1 }] });

    await expect(floorsLeft()).resolves.toStrictEqual([]);
  });

  it("take earlier failures of the same picture for the same Fable with them, and no others", async () => {
    const fable = crypto.randomUUID();
    const [picture = "", other = ""] = await uploadDrawings(me, 310, 320);
    claude.reply = { status: 529, error: { type: "overloaded_error", message: "Overloaded" } };
    await startHome(me, [picture, other], { fable });
    const elsewhere = await startHome(me, [picture]);
    await work();
    claude.reply = { text: JSON.stringify(oneRoom) };
    const good = await startHome(me, [picture], { fable });
    await work();
    await save(me, { id: fable, taken: [{ reading: good, position: 0 }] });

    await expect(floorsLeft()).resolves.toHaveLength(2);
    await expect(floorsLeft()).resolves.toStrictEqual(expect.arrayContaining([0, 1]));
    await expect(waitingHomes(me)).resolves.toContainEqual(expect.objectContaining({ id: elsewhere }));
  });

  it("aren't paid for again by a late click on a failure that a save has settled", async () => {
    const fable = crypto.randomUUID();
    const pictures = await uploadDrawings(me, 310);
    claude.reply = { status: 529, error: { type: "overloaded_error", message: "Overloaded" } };
    const failed = await startHome(me, pictures, { fable, again: true });
    await work();
    claude.reply = { text: JSON.stringify(oneRoom) };
    const good = await startHome(me, pictures, { fable });
    await work();
    await save(me, { id: fable, taken: [{ reading: good, position: 0 }] });
    const asked = claude.requests.length;

    await expect(tryAgain(me, failed, { position: 0, tryNumber: 1 })).resolves.toBe(200);

    await work();

    expect(claude.requests).toHaveLength(asked);
  });
});
