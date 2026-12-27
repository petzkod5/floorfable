import { describe, expect, it } from "vitest";

import { MAX_PAGES } from "../../../lib/floors.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { newUser } from "../../../test/accounts.ts";
import { fillAllRoom, save } from "../../../test/fables.ts";
import { upload } from "../../../test/pictures.ts";
import { tempReaders } from "../../../test/readers.ts";
import {
  cancel,
  explain,
  homeOf,
  look,
  openAnswer,
  planOf,
  start,
  startHome,
  startSearch,
  stateOf,
  tasksOf,
  uploadDrawings,
} from "../../../test/readings.ts";
import { seeWorker, takeAtOnce, work } from "../../../test/worker.ts";

const { claude, me, other: stranger } = tempReaders();

async function statusesOf(responses: Promise<Response>[]): Promise<number[]> {
  const answers = await Promise.all(responses);
  return answers.map(({ status }) => status);
}

describe("starting a reading", () => {
  it("leads to a plan with positions on the picture that is kept", async () => {
    const id = await startHome(me, await uploadDrawings(me, 340));
    const before = await tasksOf(me, id);
    await work();
    const { plan, picture: kept } = await planOf(me, id);

    expect([before, await tasksOf(me, id)]).toStrictEqual([["waiting"], ["done"]]);
    expect(kept).toMatchObject({ width: 354, height: 214 });
    expect(claude.requests[0]?.messages[0]?.content[1]?.text).toContain("354 by 214 pixels");
    expect(plan.walls[0]).toMatchObject({ start: { x: 10, y: 10 }, end: { x: 410, y: 10 }, thickness: 20 });
    expect(plan.openings.map(({ kind }) => kind)).toStrictEqual(["door", "window"]);
    expect(plan.rooms[0]?.corners[2]).toStrictEqual({ x: 410, y: 310 });
    expect(plan.stairs[0]?.path[1]).toStrictEqual({ x: 300, y: 60 });
  });

  it("does it once, however often it's asked, and never again once it has ended", async () => {
    const reading = homeOf(await uploadDrawings(me, 340));
    const loud = { ...reading, id: reading.id.toUpperCase() };
    const atOnce = await statusesOf([start(me, reading), start(me, loud), start(me, reading)]);
    await work();
    const afterwards = await start(me, reading);

    expect([...atOnce, afterwards.status]).toStrictEqual([200, 200, 200, 200]);
    await expect(afterwards.json()).resolves.toMatchObject({ tasks: [{ state: "done" }] });

    await cancel(me, reading.id);
    const ended = await statusesOf([start(me, reading), look(me, reading.id), openAnswer(me, reading.id)]);
    await work();

    expect(ended).toStrictEqual([410, 410, 404]);
    expect(claude.requests).toHaveLength(1);
  });

  it("starts nothing if it was cancelled before it arrived", async () => {
    const reading = homeOf(await uploadDrawings(me, 340));

    expect([await cancel(me, reading.id), await cancel(me, reading.id)]).toStrictEqual([204, 204]);
    await expect(start(me, reading)).resolves.toMatchObject({ status: 410 });
  });

  it("refuses a fourth unfinished home, also of several at once, but not one that comes again", async () => {
    const pictures = await uploadDrawings(me, 340);
    const readings = Array.from({ length: 5 }, () => homeOf(pictures));
    const statuses = await statusesOf(readings.map(async (reading) => start(me, reading)));
    const started = readings.filter((_, index) => statuses[index] === 200);
    const { status, error } = await explain(await start(me, homeOf(pictures)));

    expect(statuses.toSorted((first, second) => first - second)).toStrictEqual([200, 200, 200, 429, 429]);
    expect([status, error]).toStrictEqual([429, expect.stringContaining("already have 3")]);
    await expect(start(me, itemAt(started, 0))).resolves.toMatchObject({ status: 200 });
    await expect(start(stranger, homeOf(await uploadDrawings(stranger, 400)))).resolves.toMatchObject({ status: 200 });

    await work();

    await expect(start(me, homeOf(pictures))).resolves.toMatchObject({ status: 200 });
  });

  it("refuses a fourth search too, or ends the oldest that waits if no worker is there", async () => {
    const pages = await uploadDrawings(me, 345);
    const searches = [await startSearch(me, pages), await startSearch(me, pages)];
    const [underWay] = await takeAtOnce(1, 20);
    searches.push(await startSearch(me, pages));
    await seeWorker(true);
    const refused = await start(me, { kind: "search", id: crypto.randomUUID(), pages });
    await seeWorker(false);
    searches.push(await startSearch(me, pages), await startSearch(me, pages));
    const found = await statusesOf(searches.map(async (id) => look(me, id)));

    expect([underWay?.kind, refused.status]).toStrictEqual(["search", 429]);
    expect(found).toStrictEqual([200, 410, 410, 200, 200]);
  });

  it("reads nothing that would need a 51st Fable, but still reads for one of the 50", async () => {
    const full = await newUser("full@example.com");
    const mine = itemAt(await fillAllRoom(full), 0);
    const theirs = await save(stranger);
    const pictures = await uploadDrawings(full, 400);
    const refused = [homeOf(pictures), homeOf(pictures, { again: true }), homeOf(pictures, { fable: theirs })];
    const search = { kind: "search", id: crypto.randomUUID(), pages: pictures };

    await expect(statusesOf([...refused, search].map(async (reading) => start(full, reading)))).resolves.toStrictEqual([
      409, 409, 409, 409,
    ]);
    await expect(start(full, homeOf(pictures, { fable: mine }))).resolves.toMatchObject({ status: 200 });
  });

  it("keeps other people's pictures and readings to themselves", async () => {
    const pictures = await uploadDrawings(me, 340);
    const id = await startHome(me, pictures);
    await work();
    const nowhere = crypto.randomUUID();
    const answers = await Promise.all(
      [id, nowhere].map(async (one) => [
        await explain(await look(stranger, one)),
        await explain(await openAnswer(stranger, one)),
        await cancel(stranger, one),
      ]),
    );

    expect(answers[0]).toStrictEqual(answers[1]);
    expect(answers[0]).toMatchObject([{ status: 404 }, { status: 404 }, 204]);
    await expect(tasksOf(me, id)).resolves.toStrictEqual(["done"]);

    const same = await start(stranger, homeOf(await uploadDrawings(stranger, 410), { id: nowhere }));
    const unread = await uploadDrawings(me, 330);
    const theirs = [homeOf(pictures), homeOf(unread), { kind: "search", id: crypto.randomUUID(), pages: unread }];

    expect(same.status).toBe(410);
    await expect(statusesOf(theirs.map(async (reading) => start(stranger, reading)))).resolves.toStrictEqual([
      404, 404, 404,
    ]);
    expect(claude.requests).toHaveLength(1);
  });

  it("takes only well-formed requests of people who are signed in, from its own site", async () => {
    const pictures = await uploadDrawings(me, 340);
    const home = homeOf(pictures);
    const pages = Array.from({ length: MAX_PAGES + 1 }, () => itemAt(pictures, 0));
    const search = { kind: "search", id: crypto.randomUUID() };
    const refused = [
      start({}, home),
      start({ ...me, "sec-fetch-site": "cross-site" }, home),
      start(me, { ...home, floors: [] }),
      start(me, { ...home, title: "a\0b" }),
      start(me, { ...search, pages: [] }),
      start(me, { ...search, pages }),
      start(me, { ...home, id: "not-an-id" }),
      look({}, home.id),
      look(me, "not-an-id"),
      openAnswer(me, home.id, "x"),
    ];

    await expect(statusesOf(refused)).resolves.toStrictEqual([401, 403, 400, 400, 400, 400, 400, 401, 404, 404]);
  });

  it("says how many homes are ahead, and that readings are paused while no worker is there", async () => {
    await startHome(stranger, await uploadDrawings(stranger, 400));
    await startSearch(stranger, await uploadDrawings(stranger, 500));
    const id = await startHome(me, await uploadDrawings(me, 340));

    await expect(stateOf(me, id)).resolves.toMatchObject({ homesAhead: 1, isPaused: true });
  });

  it("names a damaged picture, deletes it, and asks nothing", async () => {
    const damaged = await upload(me, new TextEncoder().encode("hello"));
    const [good = ""] = await uploadDrawings(me, 340);
    const home = await startHome(me, [damaged, good]);
    const search = await startSearch(me, [good, damaged]);
    await work();

    await expect(tasksOf(me, home)).resolves.toStrictEqual(["unreadable-picture", "done"]);
    await expect(tasksOf(me, search)).resolves.toStrictEqual(["unreadable-picture"]);
    await expect(start(me, homeOf([damaged]))).resolves.toMatchObject({ status: 404 });
    expect(claude.requests).toHaveLength(1);
  });
});
