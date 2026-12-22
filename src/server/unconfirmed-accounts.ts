import type { Auth, User } from "better-auth";

import { db } from "./db.ts";
import { sendEmail } from "./email.ts";

type SignUpAgain = { api: Auth["api"]; user: User; headers: Headers };

export async function answerSignUpAgain({ api, user, headers }: SignUpAgain): Promise<void> {
  if (user.emailVerified) {
    await sendEmail({
      to: user.email,
      subject: "You already have an account",
      text: "Someone tried to create an account with this email. If it was you, sign in instead, or choose Forgot password.",
    });
    return;
  }
  const database = await db();
  database.prepare("DELETE FROM accounts WHERE userId = ? AND providerId = 'credential'").run(user.id);
  await api.requestPasswordReset({ body: { email: user.email, redirectTo: "/reset-password" }, headers });
}

export async function confirmMailboxOwner(userId: string): Promise<void> {
  const database = await db();
  database.prepare("DELETE FROM accounts WHERE userId = ? AND providerId <> 'credential'").run(userId);
  database.prepare("UPDATE users SET emailVerified = 1 WHERE id = ?").run(userId);
}
