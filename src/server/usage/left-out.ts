import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { mayOpenPanel, roleOf } from "../../lib/access-rules.ts";
import { currentDatabase } from "../current-database.ts";
import { findSuperAdmins } from "../super-admins.ts";

export type LeftOut = string[];

export async function findLeftOut(leavesOutAdmins: boolean): Promise<LeftOut> {
  const superAdmins = findSuperAdmins();
  const people = await currentDatabase()
    .selectFrom("users")
    .select(["id", "email", "emailVerified as isConfirmed", "is_admin as isAdmin", "is_left_out as isLeftOut"])
    .execute();
  return people
    .filter((person) => person.isLeftOut || (leavesOutAdmins && mayOpenPanel(roleOf(person, superAdmins))))
    .map(({ id }) => id);
}

export function isIn(leftOut: LeftOut, userId: RawBuilder<string | null>): RawBuilder<boolean> {
  return sql<boolean>`coalesce(${userId} = ANY(${leftOut}::text[]), false)`;
}
