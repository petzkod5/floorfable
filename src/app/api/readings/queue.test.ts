import { setTimeout as pause } from "node:timers/promises";

import { sql } from "kysely";
import { describe, expect, it, vi } from "vitest";

import { currentDatabase } from "../../../server/current-database.ts";
import { runWorker } from "../../../server/worker/run-worker.ts";
import { takeTask } from "../../../server/worker/take-task.ts";
import { alterDatabase } from "../../../test/database.ts";
import { holdClaude } from "../../../test/fake-claude.ts";
import { idOf } from "../../../test/people.ts";
import { MY_EMAIL, tempReaders } from "../../../test/readers.ts";
import {
  cancel,
  startHome,
  startSearch,
  stateOf,
  tasksOf,
  uploadDrawings,
  widthsAsked,
} from "../../../test/readings.ts";
import { askAll, askNext, loseWorker, prepareAll, takeAtOnce, work } from "../../../test/worker.ts";

const { claude, storage, me, other } = tempReaders();

async function start(headers: { cookie: string }, ...widths: number[]): Promise<string> {
  return startHome(headers, await uploadDrawings(headers, ...widths));
}

describe("the queue", () => {
  it("lets searches go first, then the oldest home, and one home and one search for each person", async () => {
    await start(me, 301, 302);
    await start(me, 303);
    await start(other, 311);
    await startSearch(other, await uploadDrawings(other, 340));
    await startSearch(other, await uploadDrawings(other, 341));
    await prepareAll();
    const taken = [...(await takeAtOnce(1, 20)), ...(await takeAtOnce(10, 20))];

    expect(taken.map(({ kind }) => kind)).toStrictEqual(["search", "floor", "floor", "floor"]);

    await askAll(taken);
    const rest = await takeAtOnce(10, 20);

    expect(widthsAsked(claude).filter((width) => width > 0)).toHaveLength(3);
    expect(widthsAsked(claude)).not.toContain(303);
    expect(rest.map(({ kind }) => kind).toSorted()).toStrictEqual(["floor", "search"]);
  });

  it("reads what several homes wait for with the first of them, and then the oldest first", async () => {
    await start(me, 301);
    await start(other, 311, 312);
    await start(me, 302, 301);
    await work();

    expect(widthsAsked(claude)).toStrictEqual([301, 311, 312, 302]);
  });

  it("starts no other home of a person while calls of a cancelled one go on for a third", async () => {
    const first = await start(me, 301, 302);
    await start(me, 303);
    await start(me, 301, 302);
    await prepareAll();
    const taken = await takeAtOnce(5, 20);
    await cancel(me, first);

    expect(taken).toHaveLength(2);
    await expect(takeAtOnce(5, 20)).resolves.toStrictEqual([]);

    await askAll(taken);
    await work();

    expect(widthsAsked(claude).slice(2)).toStrictEqual([303]);
  });

  it("never gives a task or a place to two workers, and keeps the place of a call that is being ended", async () => {
    const [mine, theirs] = [await start(me, 301, 302, 303), await start(other, 311, 312, 313)];
    const tasks = await Promise.all(Array.from({ length: 6 }, async () => takeTask()));

    expect(tasks.filter((task) => task !== null)).toHaveLength(2);

    await loseWorker();
    await Promise.all([stateOf(me, mine), stateOf(other, theirs)]);
    await prepareAll();
    const taken = await takeAtOnce(8, 3);

    expect(new Set(taken.map(({ id }) => id)).size).toBe(3);

    await cancel(me, mine);

    await expect(takeAtOnce(2, 3)).resolves.toStrictEqual([]);

    await askAll(taken);

    expect(widthsAsked(claude)).toStrictEqual([312]);
    await expect(takeAtOnce(2, 3)).resolves.toHaveLength(1);
  });

  it("goes on for everyone else while something holds up one person", async () => {
    await start(me, 301, 302, 303, 304, 305, 306, 307, 308);
    await startSearch(me, await uploadDrawings(me, 340));
    const theirs = await start(other, 311);
    const { promise: isOver, resolve: letGo } = Promise.withResolvers<null>();
    const { promise: isHeld, resolve: hold } = Promise.withResolvers<null>();
    await prepareAll();
    const holding = currentDatabase()
      .transaction()
      .execute(async (transaction) => {
        await sql`SELECT FROM users WHERE id = ${await idOf(MY_EMAIL)} FOR UPDATE`.execute(transaction);
        hold(null);
        await isOver;
      });
    await isHeld;
    const asking = Array.from({ length: 10 }, async () => askNext());
    await vi.waitFor(async () => expect(tasksOf(other, theirs)).resolves.toStrictEqual(["done"]), {
      timeout: 20_000,
      interval: 5,
    });
    const meanwhile = claude.requests.length;
    letGo(null);
    await Promise.all([holding, ...asking]);

    expect([meanwhile, claude.requests.length]).toStrictEqual([1, 10]);
  });

  it("keeps waiting while the storage is away, instead of failing for everyone", async () => {
    const [mine, theirs] = [await start(me, 301, 302, 303), await start(other, 311, 312, 313)];
    storage.problem = "away";
    const stop = new AbortController();
    const running = runWorker(stop.signal);
    await vi.waitFor(async () => expect(tasksOf(me, mine)).resolves.toContain("interrupted"), {
      timeout: 20_000,
      interval: 5,
    });
    await pause(600);
    stop.abort();
    await running;
    const states = [await tasksOf(me, mine), await tasksOf(other, theirs)];

    expect(states.flat().filter((state) => state === "waiting").length).toBeGreaterThan(2);
    expect(claude.requests).toHaveLength(0);
  });

  it("asks nothing while the database has no space for an answer, and goes on when it has", async () => {
    const id = await start(me, 301);
    await prepareAll();
    await alterDatabase("SET temp_file_limit = 0");

    await expect(askNext()).rejects.toThrow("temp_file_limit");

    const meanwhile = [await tasksOf(me, id), claude.requests.length];
    await alterDatabase("RESET temp_file_limit");
    await work();

    expect(meanwhile).toStrictEqual([["waiting"], 0]);
    await expect(tasksOf(me, id)).resolves.toStrictEqual(["done"]);
  });
});

describe("a worker whose leases have run out", () => {
  it("still counts the calls that it has under way", async () => {
    const [mine] = [await start(me, 301), await start(other, 311)];
    await prepareAll();
    const { isAsked, goOn } = holdClaude(claude);
    vi.stubEnv("CLAUDE_CALLS_AT_ONCE", "1");
    const stop = new AbortController();
    const running = runWorker(stop.signal);
    await isAsked;
    await loseWorker();
    await pause(1200);
    const meanwhile = [await tasksOf(me, mine), claude.requests.length];
    stop.abort();
    goOn();
    await running;

    expect(meanwhile).toStrictEqual([["interrupted"], 1]);
  });
});

describe("cancelling", () => {
  it("ends the call within two seconds and leaves the reading of another home alone", async () => {
    const [mine, theirs] = [await start(me, 301), await start(other, 311)];
    await prepareAll();
    const { isAsked } = holdClaude(claude);
    const asking = askNext();
    await isAsked;
    const cancelledAt = performance.now();
    await cancel(me, mine);
    await asking;

    expect(performance.now() - cancelledAt).toBeLessThan(2000);
    await expect(
      currentDatabase().selectFrom("claude_calls").select(["outcome", "claim", "dollars"]).execute(),
    ).resolves.toStrictEqual([{ outcome: "cancelled", claim: null, dollars: null }]);
    await expect(tasksOf(other, theirs)).resolves.toStrictEqual(["waiting"]);
  });

  it("asks nothing if it comes just before the call", async () => {
    const mine = await start(me, 301);
    await prepareAll();
    storage.whileOpened = async () => cancel(me, mine);

    await expect(askNext()).resolves.toBe(true);
    await expect(currentDatabase().selectFrom("questions").select(["state", "claim"]).execute()).resolves.toStrictEqual(
      [{ state: "cancelled", claim: null }],
    );
    expect(claude.requests).toHaveLength(0);
  });
});

describe("a worker that is asked to stop", () => {
  it("finishes the call that is under way and takes nothing new", async () => {
    const [mine, theirs] = [await start(me, 301), await start(other, 311)];
    await prepareAll();
    const { isAsked, goOn } = holdClaude(claude);
    vi.stubEnv("CLAUDE_CALLS_AT_ONCE", "1");
    const stop = new AbortController();
    const running = runWorker(stop.signal);
    await isAsked;
    stop.abort();
    goOn();
    await running;

    await expect(tasksOf(me, mine)).resolves.toStrictEqual(["done"]);
    await expect(tasksOf(other, theirs)).resolves.not.toContain("done");
    await expect(stateOf(me, mine)).resolves.toMatchObject({ isPaused: false });
    expect(claude.requests).toHaveLength(1);
  });
});
