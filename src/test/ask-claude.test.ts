import { randomUUID } from "node:crypto";

import { describe, expect, it } from "vitest";
import { z } from "zod";

import { itemAt } from "../lib/item-at.ts";
import { askClaude } from "../server/ai/ask-claude.ts";
import type { Admit, Recorded } from "../server/ai/calls.ts";
import { formatOf } from "../server/ai/claude.ts";
import { currentDatabase, transact } from "../server/current-database.ts";
import { idOf } from "./people.ts";
import { MY_EMAIL, tempReaders } from "./readers.ts";

const { claude } = tempReaders();

const question = {
  settings: { model: "claude-haiku-5-5", effort: "low" as const },
  system: "",
  format: formatOf(z.object({})),
  content: [],
};

async function ask<Refusal>(admit: Admit<Refusal>, userId?: string) {
  const purpose = { feature: "design" as const, jobId: randomUUID(), claim: randomUUID() };
  const person = userId ?? (await idOf(MY_EMAIL));
  return askClaude(question, { ...purpose, userId: person }, admit, new AbortController().signal);
}

function onceThenNo(first: Admit<"no">): Admit<"no"> {
  let isFirst = true;
  return async (record) => {
    const isAdmitted = isFirst;
    isFirst = false;
    return isAdmitted ? first(record) : "no";
  };
}

describe("a question whose record isn't saved", () => {
  it("is never sent: when it's refused, when recording fails, and when the record is rolled back", async () => {
    const heard = await Promise.all([
      ask(async (record) => {
        await record();
        return "no" as const;
      }),
      ask(
        onceThenNo(async (record) => record()),
        "nobody",
      ),
      ask(
        onceThenNo(async (record) => {
          const undone: Recorded[] = [];
          await transact(async () => {
            undone.push(await record());
            throw new Error("Undone");
          }).catch(() => null);
          return itemAt(undone, 0);
        }),
      ),
      transact(async () => ask(onceThenNo(async (record) => record()))),
    ]);

    expect(heard).toStrictEqual(heard.map(() => ({ refusal: "no" })));
    expect(claude.requests).toHaveLength(0);
    await expect(currentDatabase().selectFrom("claude_calls").selectAll().execute()).resolves.toStrictEqual([]);
  });
});
