import { describe, expect, it, vi } from "vitest";

import { itemAt } from "../../../lib/item-at.ts";
import { currentDatabase } from "../../../server/current-database.ts";
import type { FakeError } from "../../../test/fake-claude.ts";
import { noPlan, oneRoom } from "../../../test/one-room.ts";
import { picturesOf } from "../../../test/pictures.ts";
import { MY_EMAIL, tempReaders } from "../../../test/readers.ts";
import {
  cancel,
  endsOf,
  forgetReadings,
  planOf,
  startHome,
  startSearch,
  tasksOf,
  uploadDrawings,
} from "../../../test/readings.ts";
import { work } from "../../../test/worker.ts";

const { claude, me } = tempReaders();

const SECRET = "Sauna in the cellar";

const refusals: [string, number, FakeError][] = [
  ["busy", 429, { type: "rate_limit_error", message: "Slow down." }],
  ["busy", 529, { type: "overloaded_error", message: "Overloaded" }],
  ["unreachable", 500, { type: "api_error", message: "Internal" }],
  ["misconfigured", 401, { type: "authentication_error", message: "invalid x-api-key" }],
  ["misconfigured", 400, { type: "invalid_request_error", message: "That model doesn't exist." }],
  ["spend-limit", 402, { type: "billing_error", message: "Check your payment details." }],
  ["spend-limit", 400, { type: "invalid_request_error", message: "Your credit balance is too low." }],
  [
    "spend-limit",
    429,
    { type: "rate_limit_error", message: "Slow down.", details: { error_code: "enforced_spend_limit_reached" } },
  ],
];
const answers: [string, typeof claude.reply][] = [
  ["declined", { stop: "refusal" }],
  ["too-detailed", { stop: "max_tokens", text: `{"problem": "${SECRET}` }],
  ["bad-answer", { stop: "schema_enforcement_failed", text: "{}" }],
  ["bad-answer", { text: `{"problem": "${SECRET}", ${SECRET}` }],
  ["unusable-plan", { text: JSON.stringify(noPlan) }],
];

async function savedCalls(): Promise<string[]> {
  const calls = await currentDatabase()
    .selectFrom("claude_calls")
    .select(["model", "outcome", "answered_by", "dollars"])
    .orderBy("asked_at")
    .execute();
  return calls.map((call) => `${call.model} ${call.outcome} ${call.answered_by} ${call.dollars}`);
}

describe("what Claude says", () => {
  it("has a name for every problem and is asked once, with its price if there was an answer", async () => {
    const refused = await Array.fromAsync(refusals, async ([, status, error]) => readOne({ status, error }));

    expect(refused).toStrictEqual(refusals.map(([name]) => name));
    expect(claude.requests).toHaveLength(refusals.length);
    await expect(savedCalls()).resolves.toStrictEqual(refusals.map(([name]) => `claude-sonnet-5-6 ${name} null null`));

    await forgetReadings();
    const useless = await Array.fromAsync(answers, async ([, reply]) => readOne(reply));

    expect(useless).toStrictEqual(answers.map(([name]) => name));
    await expect(savedCalls()).resolves.toStrictEqual(
      ["declined", "too-detailed", "bad-answer", "bad-answer", "answered"].map(
        (outcome) => `claude-sonnet-5-6 ${outcome} claude-opus-5-6 0.00044`,
      ),
    );
  });

  it("costs what a model that declined before it has cost too, unless that was free", async () => {
    const declined = [
      { category: "bio", output_tokens: 0 },
      { category: "cyber", output_tokens: 0 },
      { category: "cyber", output_tokens: 100 },
    ];
    await Array.fromAsync(declined, async (declinedFirst) => readOne({ text: JSON.stringify(noPlan), declinedFirst }));

    await expect(savedCalls()).resolves.toStrictEqual(
      ["0.00244", "0.00044", "0.00344"].map((dollars) => `claude-sonnet-5-6 answered claude-opus-5-6 ${dollars}`),
    );
  });

  it("still tells why no home can be built from it", async () => {
    claude.reply = { text: JSON.stringify(noPlan) };
    const id = await startHome(me, await uploadDrawings(me, 310));
    await work();

    await expect(planOf(me, id)).resolves.toMatchObject({ plan: { problem: noPlan.problem } });
  });

  it("is in the log with its price, but without names, addresses or anything from the plan", async () => {
    const [info, error] = [vi.mocked(console.info), vi.mocked(console.error)];
    info.mockClear();
    error.mockClear();
    claude.reply = { text: JSON.stringify({ ...oneRoom, notes: [SECRET] }) };
    const id = await startHome(me, await uploadDrawings(me, 310), { title: "Villa Rosa" });
    await work();
    claude.reply = { text: `{"problem": "${SECRET}", ${SECRET}` };
    const search = await startSearch(me, await uploadDrawings(me, 320));
    await work();
    claude.reply = { damaged: SECRET };
    await startSearch(me, await uploadDrawings(me, 325));
    await work();
    const cancelled = await startHome(me, await uploadDrawings(me, 330), { title: "Villa Rosa" });
    await cancel(me, cancelled);
    const lines = [...info.mock.calls, ...error.mock.calls].flat().join("\n");

    expect(lines).toMatch(
      new RegExp(`Task ${id}/0 done\\. Waited .* s, prepared .* s, asked .* s, .* \\$0\\.0004`, "u"),
    );
    expect(lines).toContain(`Task ${search}/0 failed: bad-answer`);
    expect(lines).toContain(`Task ${cancelled}/0 cancelled`);
    expect(lines).toContain("SyntaxError");
    await expect(endsOf(id, search, cancelled)).resolves.toStrictEqual([
      "done, new",
      "failed, bad-answer",
      "cancelled",
    ]);
    expect(lines).not.toMatch(/Sauna|Villa|Floor 0|example\.com/u);
  });
});

describe("the pages of a search", () => {
  it("are asked about in the order they were sent in", async () => {
    await startSearch(me, await uploadDrawings(me, 330, 310, 340, 320));
    await work();
    const { content } = itemAt(itemAt(claude.requests, 0).messages, 0);
    const words = content.filter(({ type }) => type === "text").map(({ text }) => text);

    expect(words).toStrictEqual([
      "Page 1, 344 by 214 pixels:",
      "Page 2, 324 by 214 pixels:",
      "Page 3, 354 by 214 pixels:",
      "Page 4, 334 by 214 pixels:",
      "Find the complete floors.",
    ]);
  });

  it("are gone once it ends, also when it fails or is cancelled, but not those that another one needs", async () => {
    claude.reply = { stop: "refusal" };
    const pages = await uploadDrawings(me, 310, 320);
    const [first, second] = [await startSearch(me, pages), await startSearch(me, pages)];
    await cancel(me, first);
    const between = await picturesOf(MY_EMAIL);
    await work();

    expect(between).toHaveLength(2);
    await expect(tasksOf(me, second)).resolves.toStrictEqual(["declined"]);
    await expect(picturesOf(MY_EMAIL)).resolves.toStrictEqual([]);

    await cancel(me, await startSearch(me, await uploadDrawings(me, 330)));

    await expect(picturesOf(MY_EMAIL)).resolves.toStrictEqual([]);
  });
});

async function readOne(reply: typeof claude.reply): Promise<string | undefined> {
  claude.reply = reply;
  const id = await startHome(me, await uploadDrawings(me, 310));
  await work();
  const [state] = await tasksOf(me, id);
  return state;
}
