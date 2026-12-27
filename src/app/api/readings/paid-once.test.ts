import { sql } from "kysely";
import { describe, expect, it, vi } from "vitest";

import { itemAt } from "../../../lib/item-at.ts";
import { currentDatabase } from "../../../server/current-database.ts";
import { eventually } from "../../../test/eventually.ts";
import { holdClaude, willSay } from "../../../test/fake-claude.ts";
import { doubtfulRoom, noPlan, oneRoom } from "../../../test/one-room.ts";
import { tempReaders } from "../../../test/readers.ts";
import {
  cancel,
  endsOf,
  floorsOf,
  planOf,
  startHome,
  startSearch,
  tasksOf,
  uploadDrawings,
} from "../../../test/readings.ts";
import { askNext, prepareAll, stopWhileAsking, work } from "../../../test/worker.ts";

const { claude, storage, me, other } = tempReaders();

const SEARCH = "plan-search haiku-5-5 high";
const FIRST_LOOK = "plan-reading sonnet-5-6 medium";
const SECOND_LOOK = "second-look opus-5-6 medium";
const roof = { shape: "gable", small_gable_rise: 0, rise: 8, seen_from_front: "shingles" };
const foundFloor = { name: "Main level", storey: 0, page: 1, box: [8, 8, 308, 200] };

async function callsMade(): Promise<string[]> {
  const calls = await currentDatabase()
    .selectFrom("claude_calls")
    .select(["feature", "model", "effort"])
    .orderBy("asked_at")
    .execute();
  return calls.map(({ feature, model, effort }) => `${feature} ${model.replace("claude-", "")} ${effort}`);
}

async function readDrawing(width: number, again = false): Promise<string> {
  const id = await startHome(me, await uploadDrawings(me, width), { again });
  await work();
  return id;
}

async function secondsLeft(): Promise<number> {
  const { rows } = await sql<{ seconds: number }>`
    SELECT extract(epoch FROM least(question.lease_until, call.lease_until) - clock_timestamp())::float8 AS seconds
    FROM questions AS question JOIN claude_calls AS call ON call.question_id = question.id
  `.execute(currentDatabase());
  return itemAt(rows, 0).seconds;
}

async function rename(table: string, name: string): Promise<void> {
  await sql`ALTER TABLE ${sql.table(table)} RENAME TO ${sql.table(name)}`.execute(currentDatabase());
}

describe("the same picture", () => {
  it("is paid for once in two floors of a home and in the next home, also one that comes later", async () => {
    const homes = [
      await startHome(me, await uploadDrawings(me, 310, 310, 320)),
      await startHome(me, await uploadDrawings(me, 310)),
    ];
    await work();
    homes.push(await startHome(me, await uploadDrawings(me, 320)));
    await work();

    await expect(Promise.all(homes.map(async (id) => tasksOf(me, id)))).resolves.toStrictEqual([
      ["done", "done", "done"],
      ["done"],
      ["done"],
    ]);
    await expect(endsOf(...homes)).resolves.toStrictEqual([
      ...Array.from({ length: 4 }, () => "done, new"),
      "done, saved",
    ]);
    expect(claude.requests).toHaveLength(2);
  });

  it("is still read for the second home when the first is cancelled in the middle", async () => {
    const homes = [
      await startHome(me, await uploadDrawings(me, 310)),
      await startHome(me, await uploadDrawings(me, 310)),
    ];
    await prepareAll();
    const { isAsked, goOn } = holdClaude(claude);
    const asking = askNext();
    await isAsked;
    await cancel(me, itemAt(homes, 0));
    goOn();
    await asking;
    await work();

    await expect(tasksOf(me, itemAt(homes, 1))).resolves.toStrictEqual(["done"]);
    expect(claude.requests).toHaveLength(1);
  });

  it("is paid for again by somebody else", async () => {
    await readDrawing(310);
    const id = await startHome(other, await uploadDrawings(other, 310));
    await work();

    await expect(tasksOf(other, id)).resolves.toStrictEqual(["done"]);
    expect(claude.requests).toHaveLength(2);
  });

  it("gets its second look from the next worker when the others are asked to stop, and others can still join", async () => {
    willSay(claude, doubtfulRoom, oneRoom);
    const homes = [await startHome(me, await uploadDrawings(me, 310))];
    await prepareAll();
    await askNext(AbortSignal.abort());
    await stopWhileAsking(claude);
    const between = await tasksOf(me, itemAt(homes, 0));
    homes.push(await startHome(me, await uploadDrawings(me, 310)));
    await work();
    const plans = await Promise.all(homes.map(async (id) => planOf(me, id)));

    expect(between).toStrictEqual(["waiting"]);
    expect(plans.map(({ plan }) => plan.openings[0]?.start.y)).toStrictEqual([310, 310]);
    await expect(callsMade()).resolves.toStrictEqual([FIRST_LOOK, SECOND_LOOK]);
  });

  it("is asked about anew by Read this plan again, whose answer an ordinary question then uses", async () => {
    await readDrawing(310);
    const [waiting, again] = [
      await startHome(me, await uploadDrawings(me, 320)),
      await startHome(me, await uploadDrawings(me, 320), { again: true }),
    ];
    await cancel(me, waiting);
    await prepareAll();
    const { isAsked, goOn } = holdClaude(claude);
    const asking = askNext();
    await isAsked;
    const ordinary = await startHome(me, await uploadDrawings(me, 320));
    await prepareAll();
    const meanwhile = await tasksOf(me, ordinary);
    goOn();
    await asking;
    await work();

    expect(meanwhile).toStrictEqual(["waiting"]);
    await expect(tasksOf(me, again)).resolves.toStrictEqual(["done"]);
    await expect(tasksOf(me, ordinary)).resolves.toStrictEqual(["done"]);
    await expect(callsMade()).resolves.toStrictEqual([FIRST_LOOK, "read-again opus-5-6 medium"]);
  });
});

describe("an answer that is used again", () => {
  it("is the one asked for last, and never one that no home can be built from or that looked wrong", async () => {
    const larger = { ...oneRoom, measurements: [{ meters: 8, line: [10, 5, 410, 5] }] };
    const useless = [noPlan, { ...oneRoom, outer_walls: [] }, { ...oneRoom, measurements: [], guessed_width: 1e100 }];
    willSay(claude, oneRoom, larger, ...useless, doubtfulRoom);
    await readDrawing(310);
    const states = await Array.fromAsync([larger, ...useless, doubtfulRoom], async () =>
      tasksOf(me, await readDrawing(310, true)),
    );
    const { plan } = await planOf(me, await readDrawing(310));

    expect(states.flat()).toStrictEqual(["done", "unusable-plan", "unusable-plan", "unusable-plan", "done"]);
    expect(plan.dimensions[0]?.meters).toBe(8);
    expect(claude.requests).toHaveLength(6);
  });

  it("isn't one that looked wrong twice", async () => {
    willSay(claude, doubtfulRoom);
    await readDrawing(310);
    await readDrawing(310);

    await expect(callsMade()).resolves.toStrictEqual([FIRST_LOOK, SECOND_LOOK, FIRST_LOOK, SECOND_LOOK]);
  });

  it("can be a list of floors, unless it was empty", async () => {
    willSay(claude, { floors: [], roof }, { floors: [foundFloor], roof });
    const found = await Array.fromAsync([310, 310, 310], async (page) => {
      const id = await startSearch(me, await uploadDrawings(me, page));
      await work();
      return floorsOf(me, id);
    });

    expect(found.map(({ floors }) => floors.length)).toStrictEqual([0, 1, 1]);
    expect(found[2]).toStrictEqual(found[1]);
    await expect(callsMade()).resolves.toStrictEqual([SEARCH, SEARCH]);
  });
});

describe("a call under way", () => {
  it("has its lease renewed for as long as Claude takes", async () => {
    await startHome(me, await uploadDrawings(me, 310));
    await prepareAll();
    const { isAsked, goOn } = holdClaude(claude);
    const asking = askNext();
    await isAsked;
    await sql`UPDATE questions SET lease_until = clock_timestamp() + interval '5 seconds'`.execute(currentDatabase());
    await sql`UPDATE claude_calls SET lease_until = clock_timestamp() + interval '5 seconds'`.execute(
      currentDatabase(),
    );
    const clock = vi.spyOn(performance, "now").mockReturnValue(performance.now() + 15_000);
    await eventually(async () => expect(secondsLeft()).resolves.toBeGreaterThan(50));
    clock.mockRestore();
    goOn();

    await expect(asking).resolves.toBe(true);
  });

  it.each([
    ["before it", (lose: () => Promise<void>) => Object.assign(storage, { whileOpened: lose })],
    ["when its answer is there", (lose: () => Promise<void>) => Object.assign(claude, { whileAsked: lose })],
  ])("is made and paid for once if the database is away for a moment %s", async (_, whenever) => {
    const id = await startHome(me, await uploadDrawings(me, 310));
    await prepareAll();
    vi.mocked(console.error).mockClear();
    whenever(async () => rename("answers", "lost_answers"));
    const asking = askNext();
    await eventually(() => expect(console.error).toHaveBeenCalledOnce());
    await rename("lost_answers", "answers");
    await asking;

    await expect(planOf(me, id)).resolves.toMatchObject({ plan: { problem: null } });
    expect(claude.requests).toHaveLength(1);
  });
});
