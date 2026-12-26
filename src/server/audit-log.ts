import type { Selectable, SelectQueryBuilder } from "kysely";
import { z } from "zod";

import { actionsIn } from "../lib/audit.ts";
import type { AuditEntry, AuditGroup, AuditPart } from "../lib/audit.ts";
import type { HistoryReply } from "../lib/people.ts";
import { currentDatabase } from "./current-database.ts";
import type { Tables } from "./tables.ts";

type Position = { at: number; id: number };
type EntryRow = Selectable<Tables["audit_log"]>;
type AuditQuestion = { group?: AuditGroup | undefined; before?: Position | undefined };

const PART_SIZE = 50;
const HISTORY_SIZE = 50;

export const positionSchema = z
  .string()
  .regex(/^\d{1,15}-\d{1,15}$/u)
  .transform((text): Position => {
    const [at, id] = text.split("-");
    return { at: Number(at), id: Number(id) };
  });

export async function readAuditLog({ group, before }: AuditQuestion): Promise<AuditPart> {
  let asked = newestEntries().limit(PART_SIZE + 1);
  if (before) {
    asked = asked.where((eb) => eb(eb.refTuple("at", "id"), "<", eb.tuple(new Date(before.at), before.id)));
  }
  if (group) {
    asked = asked.where("action", "in", actionsIn(group));
  }
  const found = await asked.execute();
  const entries = found.slice(0, PART_SIZE).map((row) => toEntry(row));
  const last = entries.at(-1);
  return { entries, older: last && found.length > PART_SIZE ? `${last.at}-${last.id}` : null };
}

export async function readHistory(about: string): Promise<HistoryReply> {
  const rows = await newestEntries()
    .where("about", "=", about)
    .limit(HISTORY_SIZE + 1)
    .execute();
  return { entries: rows.slice(0, HISTORY_SIZE).map((row) => toEntry(row)), hasOlder: rows.length > HISTORY_SIZE };
}

function newestEntries(): SelectQueryBuilder<Tables, "audit_log", EntryRow> {
  return currentDatabase().selectFrom("audit_log").selectAll().orderBy("at", "desc").orderBy("id", "desc");
}

function toEntry({
  at,
  value_before: before,
  value_after: after,
  signed_out: signedOut,
  ...entry
}: EntryRow): AuditEntry {
  return { ...entry, at: at.getTime(), before, after, signedOut };
}
