import { sql } from "kysely";

import { BUSY } from "../../lib/auth-messages.ts";
import { runInBackground } from "../background.ts";
import { currentDatabase } from "../current-database.ts";
import { takeTurn } from "../turns.ts";
import { usageSchema } from "./use.ts";
import type { Use } from "./use.ts";

export type UsageEvent = { userId: string; fableId?: string; at?: Date; what: Use | (() => Promise<Use>) };

const LINE = "usage events";

const ADD_TO_TODAY = sql`
  ON CONFLICT (user_id, fable_id, ((at AT TIME ZONE 'UTC')::date)) WHERE name = 'fable-edited'
  DO UPDATE SET details = excluded.details || jsonb_build_object(
    'saves', (today.details ->> 'saves')::integer + 1,
    'changed', (
      SELECT coalesce(jsonb_agg(DISTINCT part), '[]')
      FROM jsonb_array_elements((today.details -> 'changed') || (excluded.details -> 'changed')) AS part
    )
  )
`;
const ONCE = sql`ON CONFLICT DO NOTHING`;

export function recordUse(...events: UsageEvent[]): void {
  if (events.length > 0) {
    runInBackground(async () => {
      const outcome = await takeTurn(LINE, async () => Array.fromAsync(events, async (event) => save(event)));
      if (outcome === BUSY) {
        throw new Error("Too many usage events were waiting, so some weren't saved.");
      }
    });
  }
}

async function save({ userId, fableId, at, what }: UsageEvent): Promise<void> {
  const { name, ...details } = usageSchema.parse(typeof what === "function" ? await what() : what);
  await sql`
    INSERT INTO usage_events AS today (at, user_id, fable_id, name, details)
    SELECT coalesce(${at ?? null}::timestamptz, clock_timestamp()), person.id, fable.id, ${name}::text,
      ${JSON.stringify(details)}::jsonb
    FROM users AS person
    LEFT JOIN fables AS fable ON fable.id = ${fableId ?? null}::uuid AND fable.user_id = person.id
    WHERE person.id = ${userId}
    ${name === "fable-edited" ? ADD_TO_TODAY : ONCE}
  `.execute(currentDatabase());
}
