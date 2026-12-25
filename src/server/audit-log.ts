import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { actionsIn, auditEntrySchema } from "../lib/audit.ts";
import type { AuditEntry, AuditGroup, AuditPart } from "../lib/audit.ts";

type Position = { at: number; id: number };
export type AuditQuestion = { group?: AuditGroup | undefined; before?: Position | undefined };

const PART_SIZE = 50;
const HISTORY_SIZE = 50;
const NEWEST: Position = { at: Number.MAX_SAFE_INTEGER, id: Number.MAX_SAFE_INTEGER };
const rowsSchema = z.array(auditEntrySchema);

export const positionSchema = z
  .string()
  .regex(/^\d{1,15}-\d{1,15}$/u)
  .transform((text): Position => {
    const [at, id] = text.split("-");
    return { at: Number(at), id: Number(id) };
  });

export function readAuditLog(database: DatabaseSync, { group, before = NEWEST }: AuditQuestion): AuditPart {
  const actions = group ? JSON.stringify(actionsIn(group)) : null;
  const rows = database
    .prepare(
      `SELECT id, at, admin, action, about, value_before AS "before", value_after AS "after" FROM audit_log
       WHERE (at, id) < (?, ?) AND (? IS NULL OR action IN (SELECT value FROM json_each(?)))
       ORDER BY at DESC, id DESC LIMIT ?`,
    )
    .all(before.at, before.id, actions, actions, PART_SIZE + 1);
  const found = rowsSchema.parse(rows);
  const entries = found.slice(0, PART_SIZE);
  const last = entries.at(-1);
  return { entries, older: last && found.length > PART_SIZE ? `${last.at}-${last.id}` : null };
}

export function readHistory(database: DatabaseSync, about: string): AuditEntry[] {
  const rows = database
    .prepare(
      `SELECT id, at, admin, action, about, value_before AS "before", value_after AS "after" FROM audit_log
       WHERE about = ? ORDER BY at DESC, id DESC LIMIT ?`,
    )
    .all(about, HISTORY_SIZE);
  return rowsSchema.parse(rows);
}
