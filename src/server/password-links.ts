import type { Answer, SignInRefusal } from "../lib/access-rules.ts";
import { hasNull } from "../lib/has-null.ts";
import { currentDatabase } from "./current-database.ts";
import { letIn } from "./people.ts";
import { passwordLinkIdentifier } from "./replaced-passwords.ts";
import { storedIdentifier } from "./stored-identifier.ts";

export async function answerLinkHolder(token: string): Promise<Answer<SignInRefusal> | null> {
  if (hasNull(token)) {
    return null;
  }
  const link = await currentDatabase()
    .selectFrom("verifications")
    .select("value")
    .where("identifier", "=", await storedIdentifier(passwordLinkIdentifier(token)))
    .where("expiresAt", ">", new Date())
    .executeTakeFirst();
  const user = link ? await letIn(link.value) : "NO_ACCOUNT";
  if (user === "NO_ACCOUNT") {
    return null;
  }
  return typeof user === "string" ? user : "yes";
}
