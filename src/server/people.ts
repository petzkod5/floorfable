import { sql } from "kysely";
import type { SelectQueryBuilder } from "kysely";

import { answerSignIn, roleOf } from "../lib/access-rules.ts";
import type { Account, Person, SignInRefusal } from "../lib/access-rules.ts";
import type { BUSY } from "../lib/auth-messages.ts";
import { hasNull } from "../lib/has-null.ts";
import type { User } from "../lib/user.ts";
import { holdConnections } from "./apps/connections.ts";
import { currentDatabase, transact } from "./current-database.ts";
import { ALL_SETTINGS, toSettings } from "./settings.ts";
import { findSuperAdmins } from "./super-admins.ts";
import type { Tables } from "./tables.ts";
import { takeTurn } from "./turns.ts";

export type SignedInUser = User & { sessionId: string };

const PERSON_COLUMNS = [
  "email",
  "emailVerified as isConfirmed",
  "is_admin as isAdmin",
  "is_blocked as isBlocked",
  "is_exception as isException",
] as const;

export async function findPerson(userId: string): Promise<Person | null> {
  if (hasNull(userId)) {
    return null;
  }
  const person = await personWithId(userId).executeTakeFirst();
  return person ?? null;
}

export async function findUnconfirmedAccount(email: string): Promise<string | null> {
  const account = await currentDatabase()
    .selectFrom("users")
    .select("id")
    .where("email", "=", email.toLowerCase())
    .where("emailVerified", "=", false)
    .executeTakeFirst();
  return account?.id ?? null;
}

export async function noteSignUp(unconfirmedId: string): Promise<void> {
  await currentDatabase()
    .updateTable("users")
    .set({ createdAt: new Date() })
    .where("id", "=", unconfirmedId)
    .where("emailVerified", "=", false)
    .execute();
}

export async function keepForLink(email: string): Promise<void> {
  await currentDatabase()
    .updateTable("users")
    .set({ link_until: sql<Date>`clock_timestamp() + interval '1 hour'` })
    .where("email", "=", email.toLowerCase())
    .where("emailVerified", "=", false)
    .execute();
}

export async function findConfirmedAccount(id: string): Promise<Account | null> {
  const account = await findAccount(id);
  return account?.isConfirmed === true ? account : null;
}

export async function hasConfirmedAccount(email: string): Promise<boolean> {
  const account = await currentDatabase()
    .selectFrom("users")
    .select("id")
    .where("email", "=", email)
    .where("emailVerified", "=", true)
    .executeTakeFirst();
  return account !== undefined;
}

export async function letIn(id: string): Promise<User | SignInRefusal | "NO_ACCOUNT"> {
  const found = hasNull(id) ? undefined : await personWithId(id).select(ALL_SETTINGS.as("settings")).executeTakeFirst();
  if (!found) {
    return "NO_ACCOUNT";
  }
  const { settings, ...person } = found;
  const account = toAccount(id, person);
  const { email, role } = account;
  const answer = answerSignIn(toSettings(settings), account);
  return answer === "yes" ? { id, email, role } : answer;
}

export async function findStillSignedIn({ id, sessionId }: SignedInUser): Promise<User | null> {
  await holdPerson(id);
  const [session] = await holdSessions(id, [sessionId]);
  const user = session === undefined ? "NO_ACCOUNT" : await letIn(id);
  return typeof user === "string" ? null : user;
}

export async function findSessionsLetIn(userId: string, sessionIds: string[]): Promise<string[]> {
  const sessions = await holdSessions(userId, sessionIds);
  return sessions.length === 0 || typeof (await letIn(userId)) === "string" ? [] : sessions;
}

export async function holdPerson(id: string): Promise<boolean> {
  const held = await personToHold(id).executeTakeFirst();
  return held !== undefined;
}

export async function holdPersonUnlessBusy(id: string): Promise<boolean> {
  const held = await personToHold(id).skipLocked().executeTakeFirst();
  return held !== undefined;
}

export async function findSessionHolders(workingAfter: Date): Promise<Account[]> {
  const people = await currentDatabase()
    .selectFrom("users")
    .select(["id", ...PERSON_COLUMNS])
    .where("id", "in", (eb) => eb.selectFrom("sessions").select("userId").where("expiresAt", ">", workingAfter))
    .execute();
  return people.map(({ id, ...person }) => toAccount(id, person));
}

export async function findPeopleWithAccess(): Promise<Account[]> {
  const people = await currentDatabase()
    .selectFrom("users")
    .select(["id", ...PERSON_COLUMNS])
    .where((eb) =>
      eb.or([
        eb("id", "in", eb.selectFrom("sessions").select("userId")),
        eb("id", "in", eb.selectFrom("oauth_consents").select("userId")),
      ]),
    )
    .execute();
  return people.map(({ id, ...person }) => toAccount(id, person));
}

export async function writeWhileSignedIn<Result>(
  user: SignedInUser,
  write: () => Promise<Result>,
): Promise<Result | "signed-out" | typeof BUSY> {
  return takeTurn(user.id, async () =>
    transact(async () => ((await findStillSignedIn(user)) ? write() : "signed-out")),
  );
}

function personWithId(id: string): SelectQueryBuilder<Tables, "users", Person> {
  return currentDatabase().selectFrom("users").select(PERSON_COLUMNS).where("id", "=", id);
}

function personToHold(id: string): SelectQueryBuilder<Tables, "users", { id: string }> {
  return currentDatabase().selectFrom("users").select("id").where("id", "=", id).forNoKeyUpdate();
}

async function holdSessions(userId: string, ids: string[]): Promise<string[]> {
  const sessions = await currentDatabase()
    .selectFrom("sessions")
    .select("id")
    .where((eb) => eb("id", "=", eb.fn.any(eb.val(ids))))
    .where("userId", "=", userId)
    .where("expiresAt", ">", sql<Date>`clock_timestamp()`)
    .orderBy("id")
    .forKeyShare()
    .execute();
  return [...sessions.map(({ id }) => id), ...(await holdConnections(userId, ids))];
}

async function findAccount(id: string): Promise<Account | null> {
  const person = await findPerson(id);
  return person && toAccount(id, person);
}

function toAccount(id: string, person: Person): Account {
  return { ...person, id, role: roleOf(person, findSuperAdmins()) };
}
