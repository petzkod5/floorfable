import type { User } from "better-auth";

import { sendLimited } from "./limited-email.ts";
import { sendPatiently } from "./patient-email.ts";

type Change = { to: string; hasJustJoined: boolean };

export async function emailPasswordLink({ email: to, emailVerified }: User, url: string): Promise<void> {
  await sendLimited("password link", {
    to,
    ...(emailVerified
      ? {
          subject: "Reset your password",
          text: `Choose a new password: ${url}\nIf you didn't ask for this, ignore it.`,
        }
      : {
          subject: "Choose a password to finish creating your account",
          text: [
            `Finish creating your account by choosing a password: ${url}`,
            "If you already chose one while signing up, the new one replaces it.",
            "If you didn't ask for an account, ignore this.",
          ].join("\n"),
        }),
  });
}

export async function emailPasswordChanged({ to, hasJustJoined }: Change): Promise<void> {
  await sendPatiently("password changed", {
    to,
    ...(hasJustJoined
      ? {
          subject: "Your account is ready",
          text: "Sign in to Floorfable with the password you just chose. Any password chosen before no longer works.\nIf this wasn't you, choose Forgot password on the sign-in page to take the account over.",
        }
      : {
          subject: "Your password was changed",
          text: "Everyone signed in to your account was signed out. If this wasn't you, choose Forgot password to take it back.",
        }),
  });
}
