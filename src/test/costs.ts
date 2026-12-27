import type { Insertable } from "kysely";

import { PUT as changeLeftOut } from "../app/api/admin/people/left-out/route.ts";
import { GET as listPeople } from "../app/api/admin/people/route.ts";
import { GET as readUsage } from "../app/api/admin/usage/route.ts";
import { peopleReplySchema } from "../lib/people.ts";
import type { PeopleReply } from "../lib/people.ts";
import { usageReplySchema } from "../lib/usage.ts";
import type { UsagePeriod, UsageReply } from "../lib/usage.ts";
import { currentDatabase } from "../server/current-database.ts";
import type { Tables } from "../server/tables.ts";
import { boss, idOf } from "./people.ts";

type SavedCall = Insertable<Tables["claude_calls"]>;

const PEOPLE = "http://localhost/api/admin/people";

export async function openPeople(): Promise<PeopleReply> {
  const response = await listPeople(new Request(PEOPLE, { headers: boss }));
  return peopleReplySchema.parse(await response.json());
}

export async function setLeftOut(id: string, isLeftOut: boolean, headers = boss): Promise<Response> {
  return changeLeftOut(new Request(PEOPLE, { method: "PUT", headers, body: JSON.stringify({ id, isLeftOut }) }));
}

export async function askUsage(period: UsagePeriod, leavesOutAdmins = false): Promise<string> {
  const address = `http://localhost/api/admin/usage?period=${period}&leavesOutAdmins=${leavesOutAdmins}`;
  const response = await readUsage(new Request(address, { headers: boss }));
  return response.text();
}

export function understandUsage(reply: string): UsageReply {
  return usageReplySchema.parse(JSON.parse(reply));
}

export async function addCall(email: string, at: number, more: Partial<SavedCall>): Promise<void> {
  const tokens = more.dollars === undefined ? null : 1;
  await currentDatabase()
    .insertInto("claude_calls")
    .values({
      id: crypto.randomUUID(),
      user_id: await idOf(email),
      question_id: crypto.randomUUID(),
      feature: "plan-reading",
      model: "claude-opus-5-6",
      effort: "medium",
      asked_at: new Date(at),
      input_tokens: tokens,
      cached_tokens: tokens,
      output_tokens: tokens,
      ...more,
    })
    .execute();
}
