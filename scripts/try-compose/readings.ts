import { randomUUID } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";

import { uploadReplySchema } from "../../src/lib/api-replies.ts";
import { itemAt } from "../../src/lib/item-at.ts";
import { readingStateSchema } from "../../src/lib/readings.ts";
import type { NewReading, TaskState } from "../../src/lib/readings.ts";
import { ask } from "./ask.ts";
import type { Visitor } from "./ask.ts";

export type Times = { waitedMs: number; tookMs: number };

const OFTEN_FOR_MS = 60_000;
const OFTEN_MS = 2000;
const SELDOM_MS = 5000;

export async function upload(visitor: Visitor, body: Buffer<ArrayBuffer>): Promise<string> {
  const uploaded = await ask("/api/pictures", { method: "POST", headers: visitor, body });
  return uploadReplySchema.parse(await uploaded.json()).id;
}

export function homeOf(picture: string): NewReading {
  const floors = [{ name: "Main floor", storey: 0, picture }];
  return { kind: "home", id: randomUUID(), title: "Home", roof: null, fable: randomUUID(), again: false, floors };
}

export async function read(visitor: Visitor, reading: NewReading, longestMs: number): Promise<Times> {
  const startedAt = performance.now();
  let waitedMs: number | null = null;
  await ask("/api/readings", { method: "POST", headers: visitor, body: JSON.stringify(reading) });
  for await (const { state, problem } of statesOf(visitor, reading.id)) {
    const tookMs = performance.now() - startedAt;
    if (state === "failed" || tookMs > longestMs) {
      throw new Error(`A reading didn't arrive. It's ${state}: ${problem ?? "it took too long"}.`);
    }
    waitedMs ??= state === "reading" || state === "done" ? tookMs : null;
    if (state === "done") {
      return { waitedMs: waitedMs ?? tookMs, tookMs };
    }
  }
  throw new Error("Nobody follows this reading any more.");
}

async function* statesOf(visitor: Visitor, id: string): AsyncGenerator<TaskState> {
  const startedAt = performance.now();
  while (true) {
    yield nextState(visitor, id, performance.now() - startedAt < OFTEN_FOR_MS ? OFTEN_MS : SELDOM_MS);
  }
}

async function nextState(visitor: Visitor, id: string, wait: number): Promise<TaskState> {
  await pause(wait);
  const response = await ask(`/api/readings/${id}`, { headers: visitor });
  return itemAt(readingStateSchema.parse(await response.json()).tasks, 0);
}
