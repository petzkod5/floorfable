import { isDeepStrictEqual } from "node:util";

import { sql } from "kysely";

import {
  answerSignIn,
  isAlwaysLeftOut,
  keepsSessions,
  mayChangeRole,
  mayChooseException,
  mayLeaveOut,
  mayManage,
  roleOf,
} from "../lib/access-rules.ts";
import type { Account, Role } from "../lib/access-rules.ts";
import type { AuditAction } from "../lib/audit.ts";
import type { ListedPerson } from "../lib/people.ts";
import { changeAsAdmin } from "./admin-change.ts";
import type { Admin } from "./admin-change.ts";
import { endConnectionsOf } from "./apps/connections.ts";
import { currentDatabase } from "./current-database.ts";
import { forgetCounts } from "./lockout.ts";
import { findConfirmedAccount } from "./people.ts";
import { fail } from "./requests.ts";
import { readSettings } from "./settings.ts";
import { findSuperAdmins } from "./super-admins.ts";

type Outcome = "changed" | "wrong-address";
type PersonChange = {
  isAllowed: (admin: Role, person: Role) => boolean;
  apply: (person: Account) => Promise<{ result: Outcome; action: AuditAction | null }>;
};
type PersonRow = Omit<ListedPerson, "role" | "joinedAt" | "lastSeenAt" | "costs"> & {
  isAdmin: boolean;
  createdAt: Date;
  lastSeenAt: Date | null;
};
type Mark = "is_admin" | "is_blocked" | "is_exception";

const NO_LONGER_HERE = "That account doesn't exist any more.";

export async function listPeople(): Promise<Omit<ListedPerson, "costs">[]> {
  const superAdmins = findSuperAdmins();
  const settings = await readSettings();
  const { rows } = await sql<PersonRow>`
    SELECT users.id, users.email, is_admin AS "isAdmin", is_blocked AS "isBlocked", is_exception AS "isException",
      is_left_out AS "isLeftOut", "createdAt", last_seen_at AS "lastSeenAt",
      (SELECT count(*) FROM fables WHERE user_id = users.id) AS fables,
      ARRAY(SELECT DISTINCT "providerId" FROM accounts WHERE "userId" = users.id ORDER BY 1) AS "signsInWith",
      used.sent_by AS "invitedBy", NULLIF(used.email, users.email) AS "invitedAs"
    FROM users
    LEFT JOIN LATERAL (
      SELECT sent_by, invites.email FROM invites WHERE account_id = users.id AND outcome = 'used' LIMIT 1
    ) AS used ON true
    WHERE "emailVerified" ORDER BY users.email
  `.execute(currentDatabase());
  return rows.map(({ isAdmin, isBlocked, createdAt, lastSeenAt, ...person }) => {
    const role = roleOf({ email: person.email, isConfirmed: true, isAdmin }, superAdmins);
    const standing = { isConfirmed: true, isBlocked, isException: person.isException, role };
    return {
      ...person,
      role,
      isBlocked: answerSignIn(settings, standing) === "BLOCKED",
      isLeftOut: isAlwaysLeftOut(person.isLeftOut, role),
      joinedAt: createdAt.getTime(),
      lastSeenAt: lastSeenAt?.getTime() ?? null,
    };
  });
}

export async function changePerson(admin: Admin, id: string, change: PersonChange): Promise<Response> {
  const result = await changeAsAdmin<Outcome | "gone">(admin, {
    isAllowed: async (me) => {
      const person = await findConfirmedAccount(id);
      return person === null || change.isAllowed(me.role, person.role);
    },
    apply: async () => {
      const person = await findConfirmedAccount(id);
      if (!person) {
        return { result: "gone", entry: null };
      }
      const { result: outcome, action } = await change.apply(person);
      if (action !== null) {
        await endOutdatedSessions(person);
      }
      return { result: outcome, entry: action && { action, about: person.email, before: null, after: null } };
    },
  });
  return replyTo(result);
}

export function setBlocked(isBlocked: boolean): PersonChange {
  return {
    isAllowed: mayManage,
    apply: async ({ id, isBlocked: before }) => {
      if (before === isBlocked) {
        return { result: "changed", action: null };
      }
      await mark(id, "is_blocked", isBlocked);
      return { result: "changed", action: isBlocked ? "blocked" : "unblocked" };
    },
  };
}

export function setAdmin(isAdmin: boolean): PersonChange {
  return {
    isAllowed: mayChangeRole,
    apply: async ({ id, isAdmin: before }) => {
      if (before === isAdmin) {
        return { result: "changed", action: null };
      }
      await mark(id, "is_admin", isAdmin);
      return { result: "changed", action: isAdmin ? "made-admin" : "removed-admin" };
    },
  };
}

export function setException(isException: boolean): PersonChange {
  return {
    isAllowed: mayChooseException,
    apply: async ({ id, isException: before }) => {
      if (before === isException) {
        return { result: "changed", action: null };
      }
      await mark(id, "is_exception", isException);
      return { result: "changed", action: isException ? "made-exception" : "removed-exception" };
    },
  };
}

export function setLeftOut(isLeftOut: boolean): PersonChange {
  return {
    isAllowed: mayLeaveOut,
    apply: async ({ id }) => {
      const { numUpdatedRows } = await currentDatabase()
        .updateTable("users")
        .set({ is_left_out: isLeftOut })
        .where("id", "=", id)
        .where("is_left_out", "!=", isLeftOut)
        .executeTakeFirstOrThrow();
      const action = isLeftOut ? "left-out" : "counted-again";
      return { result: "changed", action: numUpdatedRows === 0n ? null : action };
    },
  };
}

export function deleteAccount(typedEmail: string): PersonChange {
  return {
    isAllowed: mayManage,
    apply: async ({ id, email }) => {
      if (typedEmail !== email.toLowerCase()) {
        return { result: "wrong-address", action: null };
      }
      const database = currentDatabase();
      await database.deleteFrom("users").where("id", "=", id).execute();
      await database.deleteFrom("verifications").where("value", "=", id).execute();
      await forgetCounts(email);
      return { result: "changed", action: "deleted" };
    },
  };
}

export function failGoneAccount(): Response {
  return fail(410, NO_LONGER_HERE);
}

async function endOutdatedSessions(before: Account): Promise<void> {
  const after = await findConfirmedAccount(before.id);
  const hasSameStanding = isDeepStrictEqual(before, after);
  if (after && !hasSameStanding && !keepsSessions(await readSettings(), before, after)) {
    await currentDatabase().deleteFrom("sessions").where("userId", "=", after.id).execute();
    await endConnectionsOf([after.id]);
  }
}

async function mark(id: string, name: Mark, isSet: boolean): Promise<void> {
  await currentDatabase()
    .updateTable("users")
    .set({ [name]: isSet })
    .where("id", "=", id)
    .execute();
}

function replyTo(result: Outcome | "gone" | "not-allowed"): Response {
  if (result === "changed") {
    return new Response(null, { status: 204 });
  }
  if (result === "gone") {
    return failGoneAccount();
  }
  return result === "not-allowed"
    ? fail(403, "You can't change that account.")
    : fail(400, "That isn't the address of this account, so nothing was deleted.");
}
