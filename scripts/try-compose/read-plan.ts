import { readFile } from "node:fs/promises";

import { readPlanReplySchema } from "../../src/lib/api-replies.ts";
import { ask } from "./ask.ts";
import type { Visitor } from "./ask.ts";
import { homeOf, read, upload } from "./readings.ts";

const LONGEST_MS = 60_000;

export async function readPlan(visitor: Visitor): Promise<string[]> {
  const home = homeOf(await upload(visitor, await readFile("public/sample-main-floor.png")));
  await read(visitor, home, LONGEST_MS);
  const answer = await ask(`/api/readings/${home.id}/answers/0`, { headers: visitor });
  const { plan, picture } = readPlanReplySchema.parse(await answer.json());
  await ask(`/api/pictures/${picture.id}`, { headers: visitor });
  return plan.rooms.map(({ name }) => name);
}
