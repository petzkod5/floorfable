import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { isAlwaysLeftOut, mayOpenPanel, roleOf } from "../../lib/access-rules.ts";
import { currentDatabase } from "../current-database.ts";
import { findSuperAdmins } from "../super-admins.ts";

export type LeftOut = string[];

export async function findLeftOut(): Promise<{ marked: LeftOut; markedAndAdmins: LeftOut }> {
  const superAdmins = findSuperAdmins();
  const people = await currentDatabase()
    .selectFrom("users")
    .select(["id", "email", "emailVerified as isConfirmed", "is_admin as isAdmin", "is_left_out as isMarked"])
    .execute();
  const known = people.map((person) => ({ ...person, role: roleOf(person, superAdmins) }));
  const marked = known.filter(({ isMarked, role }) => isAlwaysLeftOut(isMarked, role));
  const admins = known.filter(({ role }) => mayOpenPanel(role));
  return { marked: idsOf(marked), markedAndAdmins: idsOf([...marked, ...admins]) };
}

function idsOf(people: { id: string }[]): LeftOut {
  return people.map(({ id }) => id);
}

export function isIn(leftOut: LeftOut, userId: RawBuilder<string | null>): RawBuilder<boolean> {
  return sql<boolean>`coalesce(${userId} = ANY(${leftOut}::text[]), false)`;
}
