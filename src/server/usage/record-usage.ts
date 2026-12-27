import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { BUSY } from "../../lib/auth-messages.ts";
import { runInBackground } from "../background.ts";
import { currentDatabase } from "../current-database.ts";
import { writeWhileSignedIn } from "../people.ts";
import type { SignedInUser } from "../people.ts";
import { takeTurn } from "../turns.ts";
import { storedEventSchema } from "./events.ts";
import type { StoredEvent, UsageEvent } from "./events.ts";

const MOST_A_DAY = 1000;
const ONCE_A_DAY = sql`ON CONFLICT DO NOTHING`;
const ADDED_TO_THE_DAY = sql`
  ON CONFLICT (user_id, fable_id, name, ((at AT TIME ZONE 'UTC')::date))
    WHERE name IN ('fable-opened', 'fable-edited') AND user_id IS NOT NULL AND fable_id IS NOT NULL
  DO UPDATE SET at = greatest(usage_events.at, excluded.at), details = jsonb_build_object(
    'parts', (
      SELECT coalesce(jsonb_agg(DISTINCT part), '[]')
      FROM jsonb_array_elements((usage_events.details -> 'parts') || (excluded.details -> 'parts')) AS part
    ),
    'saves', (usage_events.details ->> 'saves')::integer + (excluded.details ->> 'saves')::integer,
    'products', excluded.details -> 'products'
  )
`;

export function recordUsage(events: UsageEvent[]): void {
  if (events.length > 0) {
    runInBackground(async () => {
      if ((await takeTurn("usage events", async () => Array.fromAsync(events, writeEvent))) === BUSY) {
        throw new Error(`Too much was waiting to be written, so ${events.length} usage events were left out.`);
      }
    });
  }
}

export async function writeAndRecord<Result>(
  user: SignedInUser,
  write: (events: UsageEvent[]) => Promise<Result>,
): Promise<Result | "signed-out" | typeof BUSY> {
  const written = await writeWhileSignedIn(user, async () => {
    const events: UsageEvent[] = [];
    return { result: await write(events), events };
  });
  if (typeof written === "string") {
    return written;
  }
  recordUsage(written.events);
  return written.result;
}

async function writeEvent(event: UsageEvent): Promise<void> {
  const { at, userId, fableId } = event;
  const { name, details } = await toStored(event);
  await sql`
    WITH person AS (SELECT id FROM users WHERE id = ${userId} FOR KEY SHARE),
      home AS (SELECT id FROM fables WHERE id = ${fableId} AND user_id = (SELECT id FROM person) FOR KEY SHARE)
    INSERT INTO usage_events (at, user_id, fable_id, name, details)
    SELECT ${at}, (SELECT id FROM person), (SELECT id FROM home), ${name}, ${JSON.stringify(details)}
    WHERE NOT EXISTS (
      SELECT FROM usage_events
      WHERE user_id = ${userId} AND at > ${at}::timestamptz - interval '1 day' OFFSET ${MOST_A_DAY - 1}
    )
    ${whenRepeated(name)}
  `.execute(currentDatabase());
}

async function toStored({ name, details, fableId }: UsageEvent): Promise<StoredEvent> {
  const counts = name === "fable-edited" && { saves: 1, products: await countProducts(fableId) };
  return storedEventSchema.parse({ name, details: { ...details, ...counts } });
}

async function countProducts(fableId: string | null): Promise<number> {
  const floors = await currentDatabase()
    .selectFrom("fable_floors")
    .select("arrangement")
    .where("fable_id", "=", fableId)
    .execute();
  const pieces = floors.flatMap(({ arrangement }) => arrangement?.pieces ?? []);
  return pieces.filter(({ kind }) => kind === "product").length;
}

function whenRepeated(name: StoredEvent["name"]): RawBuilder<unknown> {
  return name === "fable-edited" ? ADDED_TO_THE_DAY : ONCE_A_DAY;
}
