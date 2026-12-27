import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { setTimeout as pause } from "node:timers/promises";

import { readPlanReplySchema, uploadReplySchema } from "../../src/lib/api-replies.ts";
import { itemAt } from "../../src/lib/item-at.ts";
import { readingStateSchema } from "../../src/lib/readings.ts";
import type { NewReading } from "../../src/lib/readings.ts";
import { ask } from "./first-admin.ts";

type Headers = Record<string, string>;

const NEXT_LOOK_MS = 500;
const LONGEST_MS = 60_000;

export async function readPlan(visitor: Headers): Promise<string[]> {
  const picture = await upload(visitor);
  const id = randomUUID();
  const floors = [{ name: "Main floor", storey: 0, picture }];
  const home: NewReading = { kind: "home", id, title: "Home", roof: null, fable: randomUUID(), again: false, floors };
  await ask("/api/readings", { method: "POST", headers: visitor, body: JSON.stringify(home) });
  await untilRead(visitor, id, Date.now() + LONGEST_MS);
  const answer = await ask(`/api/readings/${id}/answers/0`, { headers: visitor });
  const { plan, picture: prepared } = readPlanReplySchema.parse(await answer.json());
  await ask(`/api/pictures/${prepared.id}`, { headers: visitor });
  return plan.rooms.map(({ name }) => name);
}

async function upload(visitor: Headers): Promise<string> {
  const body = await readFile("public/sample-plan.png");
  const uploaded = await ask("/api/pictures", { method: "POST", headers: visitor, body });
  return uploadReplySchema.parse(await uploaded.json()).id;
}

async function untilRead(visitor: Headers, id: string, deadline: number): Promise<void> {
  const response = await ask(`/api/readings/${id}`, { headers: visitor });
  const { state, problem } = itemAt(readingStateSchema.parse(await response.json()).tasks, 0);
  if (state === "done") {
    return;
  }
  if (state === "failed" || Date.now() > deadline) {
    throw new Error(`The plan wasn't read. It's ${state}: ${problem ?? "it took too long"}.`);
  }
  await pause(NEXT_LOOK_MS);
  await untilRead(visitor, id, deadline);
}
