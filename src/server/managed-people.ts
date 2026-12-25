import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import {
  answerSignIn,
  keepsSessions,
  mayChangeRole,
  mayChooseException,
  mayManage,
  roleOf,
} from "../lib/access-rules.ts";
import type { Account, Role } from "../lib/access-rules.ts";
import type { AuditAction } from "../lib/audit.ts";
import type { ListedPerson } from "../lib/people.ts";
import { changeAsAdmin } from "./admin-change.ts";
import type { Admin } from "./admin-change.ts";
import { fingerprint } from "./fingerprint.ts";
import { findConfirmedAccount } from "./people.ts";
import { fail } from "./requests.ts";
import { readSettings } from "./settings.ts";
import { findSuperAdmins } from "./super-admins.ts";

type Outcome = "changed" | "wrong-address";
type PersonChange = {
  isAllowed: (admin: Role, person: Role) => boolean;
  apply: (database: DatabaseSync, person: Account) => { result: Outcome; action: AuditAction | null };
};

const NO_LONGER_HERE = "That account doesn't exist any more.";
const rowSchema = z.object({
  id: z.string(),
  email: z.string(),
  isAdmin: z.number(),
  isBlocked: z.number(),
  isException: z.number(),
  fables: z.number(),
  createdAt: z.string(),
  lastSeenAt: z.number().nullable(),
  services: z.string().nullable(),
  invitedBy: z.string().nullable(),
});

export function listPeople(database: DatabaseSync): ListedPerson[] {
  const superAdmins = findSuperAdmins();
  const settings = readSettings(database);
  const rows = database
    .prepare(
      `SELECT id, email, is_admin AS isAdmin, is_blocked AS isBlocked, is_exception AS isException,
         ifnull(saved.amount, 0) AS fables, createdAt, last_seen_at AS lastSeenAt,
         (SELECT group_concat(DISTINCT providerId) FROM accounts WHERE userId = users.id) AS services,
         (SELECT sent_by FROM invites WHERE account_id = users.id AND outcome = 'used') AS invitedBy
       FROM users
       LEFT JOIN (SELECT user_id, COUNT(*) AS amount FROM fables GROUP BY user_id) AS saved ON saved.user_id = users.id
       WHERE emailVerified = 1 ORDER BY email`,
    )
    .all();
  return rows.map((row) => {
    const { isAdmin, isBlocked, isException: wasChosen, createdAt, services, ...person } = rowSchema.parse(row);
    const role = roleOf({ email: person.email, isConfirmed: true, isAdmin: isAdmin === 1 }, superAdmins);
    const isException = wasChosen === 1;
    const standing = { isConfirmed: true, isBlocked: isBlocked === 1, isException, role };
    return {
      ...person,
      role,
      isException,
      isBlocked: answerSignIn(settings, standing) === "BLOCKED",
      joinedAt: Date.parse(createdAt),
      signsInWith: services?.split(",") ?? [],
    };
  });
}

export async function changePerson(admin: Admin, id: string, change: PersonChange): Promise<Response> {
  const result = await changeAsAdmin<Outcome | "gone">(admin, {
    isAllowed: (me, database) => {
      const person = findConfirmedAccount(database, id);
      return person === null || change.isAllowed(me.role, person.role);
    },
    apply: (database) => {
      const person = findConfirmedAccount(database, id);
      if (!person) {
        return { result: "gone", entry: null };
      }
      const { result: outcome, action } = change.apply(database, person);
      if (action !== null) {
        endOutdatedSessions(database, person);
      }
      return { result: outcome, entry: action && { action, about: person.email, before: null, after: null } };
    },
  });
  return replyTo(result);
}

export function setBlocked(isBlocked: boolean): PersonChange {
  return {
    isAllowed: mayManage,
    apply: (database, person) => {
      if (person.isBlocked === isBlocked) {
        return { result: "changed", action: null };
      }
      database.prepare("UPDATE users SET is_blocked = ? WHERE id = ?").run(Number(isBlocked), person.id);
      return { result: "changed", action: isBlocked ? "blocked" : "unblocked" };
    },
  };
}

export function setAdmin(isAdmin: boolean): PersonChange {
  return {
    isAllowed: mayChangeRole,
    apply: (database, person) => {
      if (person.isAdmin === isAdmin) {
        return { result: "changed", action: null };
      }
      database.prepare("UPDATE users SET is_admin = ? WHERE id = ?").run(Number(isAdmin), person.id);
      return { result: "changed", action: isAdmin ? "made-admin" : "removed-admin" };
    },
  };
}

export function setException(isException: boolean): PersonChange {
  return {
    isAllowed: mayChooseException,
    apply: (database, person) => {
      if (person.isException === isException) {
        return { result: "changed", action: null };
      }
      database.prepare("UPDATE users SET is_exception = ? WHERE id = ?").run(Number(isException), person.id);
      return { result: "changed", action: isException ? "made-exception" : "removed-exception" };
    },
  };
}

export function deleteAccount(typedEmail: string): PersonChange {
  return {
    isAllowed: mayManage,
    apply: (database, { id, email }) => {
      if (typedEmail !== email.toLowerCase()) {
        return { result: "wrong-address", action: null };
      }
      database.prepare("DELETE FROM verifications WHERE value = ?").run(id);
      database.prepare("DELETE FROM password_tries WHERE person = ?").run(fingerprint(email));
      database.prepare("DELETE FROM users WHERE id = ?").run(id);
      return { result: "changed", action: "deleted" };
    },
  };
}

export function failGoneAccount(): Response {
  return fail(410, NO_LONGER_HERE);
}

function endOutdatedSessions(database: DatabaseSync, before: Account): void {
  const after = findConfirmedAccount(database, before.id);
  if (after && !keepsSessions(readSettings(database), before, after)) {
    database.prepare("DELETE FROM sessions WHERE userId = ?").run(after.id);
  }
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
