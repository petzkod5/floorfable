import { currentDatabase } from "./current-database.ts";
import { shareAccess } from "./locks.ts";
import { wasCheckedAgainst } from "./password-turns.ts";

type SignIn = { userId: string; token: string; password: string };
type ResetLink = { value: string; identifier: string };
type Credential = { id: string; password: string };

export function passwordLinkIdentifier(token: string): string {
  return `reset-password:${token}`;
}

export async function findCredential(userId: string): Promise<Credential | null> {
  const credential = await currentDatabase()
    .selectFrom("accounts")
    .select(["id", "password"])
    .where("userId", "=", userId)
    .where("providerId", "=", "credential")
    .executeTakeFirst();
  const password = credential?.password ?? null;
  return credential && password !== null ? { id: credential.id, password } : null;
}

export async function endIfPasswordWasReplaced({ userId, token, password }: SignIn): Promise<boolean> {
  const credential = await findCredential(userId);
  if (credential && wasCheckedAgainst(password, credential.password)) {
    return false;
  }
  await currentDatabase().deleteFrom("sessions").where("token", "=", token).execute();
  return true;
}

export async function startReset({ value: userId, identifier }: ResetLink): Promise<void> {
  await shareAccess();
  const database = currentDatabase();
  await database.selectFrom("users").select("id").where("id", "=", userId).forUpdate().execute();
  await database
    .deleteFrom("verifications")
    .where("value", "=", userId)
    .where("identifier", "<>", identifier)
    .execute();
}
