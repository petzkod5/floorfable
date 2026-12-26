import { currentDatabase } from "./current-database.ts";
import { checkPassword } from "./passwords.ts";

type SignIn = { userId: string; token: string; password: string };
type Credential = { id: string; password: string };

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
  if (await checkPassword(password, credential?.password ?? "")) {
    return false;
  }
  await currentDatabase().deleteFrom("sessions").where("token", "=", token).execute();
  return true;
}

export async function dropResetLinks(userId: string): Promise<void> {
  await currentDatabase()
    .deleteFrom("verifications")
    .where("value", "=", userId)
    .where("identifier", "like", "reset-password:%")
    .execute();
}
