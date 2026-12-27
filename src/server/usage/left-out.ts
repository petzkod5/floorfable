import { sql } from "kysely";
import type { RawBuilder } from "kysely";

import { isAlwaysLeftOut, mayOpenPanel, roleOf } from "../../lib/access-rules.ts";
import { currentDatabase } from "../current-database.ts";
import { findSuperAdmins } from "../super-admins.ts";

export type LeftOut = string[];

export async function findLeftOut(leavesOutAdmins: boolean): Promise<LeftOut> {
  const superAdmins = findSuperAdmins();
  const people = await currentDatabase()
    .selectFrom("users")
    .select(["id", "email", "emailVerified as isConfirmed", "is_admin as isAdmin", "is_left_out as isMarked"])
    .execute();
  return people
    .filter((person) => {
      const role = roleOf(person, superAdmins);
      return isAlwaysLeftOut(person.isMarked, role) || (leavesOutAdmins && mayOpenPanel(role));
    })
    .map(({ id }) => id);
}

export function isIn(leftOut: LeftOut, userId: RawBuilder<string | null>): RawBuilder<boolean> {
  return sql<boolean>`coalesce(${userId} = ANY(${leftOut}::text[]), false)`;
}
