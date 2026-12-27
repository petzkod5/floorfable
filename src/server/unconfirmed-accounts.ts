import type { Auth, BetterAuthOptions, User } from "better-auth";
import type { OAuth2UserInfo } from "better-auth/oauth2";

import { EMAIL_UNCONFIRMED_THERE, EMAIL_UNUSABLE, PASSWORD_NEEDED } from "../lib/auth-messages.ts";
import { hasText } from "../lib/has-text.ts";
import { emailSchema } from "./auth-bodies.ts";
import { authRefusal, backToSignIn } from "./auth-refusal.ts";
import { runInBackground } from "./background.ts";
import { findOpenedInvite } from "./invite-link.ts";
import { answerNewcomer, confirmAccount, startAgain } from "./joining.ts";
import { isKnownBrowser } from "./known-browser.ts";
import { sendLimited } from "./limited-email.ts";
import { findPerson, keepForLink } from "./people.ts";
import { findCredential } from "./replaced-passwords.ts";

type Recipient = { api: Auth["api"]; user: User; headers: Headers };
type ValidateUserInfo = NonNullable<NonNullable<BetterAuthOptions["user"]>["validateUserInfo"]>;
type Profile = Parameters<ValidateUserInfo>[0]["user"];
type Action = Parameters<ValidateUserInfo>[0]["source"]["action"];
type TheirProfile = Pick<OAuth2UserInfo, "email" | "emailVerified">;

export function refuseUnconfirmedProfile(_tokens: unknown, profile: OAuth2UserInfo): null {
  const problem = findProblem(profile);
  if (problem !== null) {
    throw authRefusal("FORBIDDEN", problem);
  }
  return null;
}

export function sendBackUnconfirmedProfile(profile: TheirProfile): Record<string, never> {
  const problem = findProblem(profile);
  if (problem !== null) {
    throw backToSignIn(problem);
  }
  return {};
}

export const checkProfile: ValidateUserInfo = async ({ user, source }) => {
  const refusal = source.method === "oauth" ? await refuseProfile(user, source.action) : null;
  return refusal === null ? undefined : { error: refusal };
};

export async function answerSignUpAgain({ api, user, headers }: Recipient): Promise<void> {
  if (await startAgain(user, await findOpenedInvite(headers))) {
    await sendPasswordLink({ api, user, headers });
    return;
  }
  await sendLimited("anything else", {
    to: user.email,
    subject: "You already have an account",
    text: "Someone tried to create an account with this email. If it was you, sign in instead, or choose Forgot password.",
  });
}

export async function sendConfirmation(recipient: Recipient, url: string): Promise<void> {
  const { user } = recipient;
  await keepForLink(user.email);
  if ((await findCredential(user.id)) === null) {
    runInBackground(async () => sendPasswordLink(recipient));
    return;
  }
  runInBackground(async () =>
    sendLimited("anything else", {
      to: user.email,
      subject: "Verify your email",
      text: [
        `Finish creating your account: ${url}`,
        "Open the link in the browser you signed up in. Anywhere else, you'll be asked to choose a new password.",
        "If you didn't ask for this, don't open the link.",
      ].join("\n"),
    }),
  );
}

export async function confirmThroughLink(recipient: Recipient): Promise<void> {
  const { user, headers } = recipient;
  const answer = await confirmAccount(user, async () => isKnownBrowser(user.id, headers));
  if (answer === PASSWORD_NEEDED) {
    runInBackground(async () => sendPasswordLink(recipient));
  }
  if (answer !== "yes") {
    throw backToSignIn(answer);
  }
}

function findProblem({ email, emailVerified }: TheirProfile): string | null {
  if (!hasText(email)) {
    return null;
  }
  if (String(emailVerified) !== "true") {
    return EMAIL_UNCONFIRMED_THERE;
  }
  return emailSchema.safeParse(email).success ? null : EMAIL_UNUSABLE;
}

async function refuseProfile({ id, email, emailVerified }: Profile, action: Action): Promise<string | null> {
  if (emailVerified !== true) {
    return EMAIL_UNCONFIRMED_THERE;
  }
  const person = action === "create-user" ? null : await findPerson(String(id));
  if (action === "create-user" || person?.isConfirmed === true) {
    return null;
  }
  const answer = await answerNewcomer({ email: String(email), invite: null });
  return answer === "yes" ? null : answer;
}

async function sendPasswordLink({ api, user, headers: received }: Recipient): Promise<void> {
  const headers = new Headers(received);
  headers.delete("cookie");
  await api.requestPasswordReset({ body: { email: user.email, redirectTo: "/reset-password" }, headers });
}
