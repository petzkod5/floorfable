import { z } from "zod";

import { db } from "./db.ts";
import { checkPassword } from "./passwords.ts";

type SignIn = { userId: string; token: string; password: string };

const credentialSchema = z.object({ id: z.string(), password: z.string() });
type Credential = z.infer<typeof credentialSchema>;

export async function findCredential(userId: string): Promise<Credential | null> {
  const database = await db();
  const row = database
    .prepare("SELECT id, password FROM accounts WHERE userId = ? AND providerId = 'credential'")
    .get(userId);
  return credentialSchema.safeParse(row).data ?? null;
}

export async function endIfPasswordWasReplaced({ userId, token, password }: SignIn): Promise<boolean> {
  const credential = await findCredential(userId);
  if (await checkPassword(password, credential?.password ?? "")) {
    return false;
  }
  const database = await db();
  database.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  return true;
}

export async function dropResetLinks(userId: string): Promise<void> {
  const database = await db();
  database.prepare("DELETE FROM verifications WHERE value = ? AND identifier LIKE 'reset-password:%'").run(userId);
}
