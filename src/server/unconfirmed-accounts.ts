import type { Auth, BetterAuthOptions, User } from "better-auth";
import { APIError } from "better-auth/api";
import type { OAuth2UserInfo } from "better-auth/oauth2";

import { EMAIL_UNCONFIRMED_THERE, PASSWORD_NEEDED } from "../lib/auth-messages.ts";
import { hasText } from "../lib/has-text.ts";
import { authRefusal } from "./auth-refusal.ts";
import { runInBackground } from "./background.ts";
import { db } from "./db.ts";
import { sendEmail } from "./email.ts";
import { findOpenedInvite } from "./invite-link.ts";
import { answerNewcomer, answerUnconfirmed, confirmAccount, startAgain } from "./joining.ts";
import type { Confirmation } from "./joining.ts";
import { isKnownBrowser } from "./known-browser.ts";
import { findPerson } from "./people.ts";

type Recipient = { api: Auth["api"]; user: User; headers: Headers };
type ValidateUserInfo = NonNullable<NonNullable<BetterAuthOptions["user"]>["validateUserInfo"]>;
type Profile = Parameters<ValidateUserInfo>[0]["user"];
type Action = Parameters<ValidateUserInfo>[0]["source"]["action"];
type TheirProfile = Pick<OAuth2UserInfo, "email" | "emailVerified">;

export function refuseUnconfirmedProfile(_tokens: unknown, profile: OAuth2UserInfo): null {
  if (isUnconfirmedThere(profile)) {
    throw authRefusal("FORBIDDEN", EMAIL_UNCONFIRMED_THERE);
  }
  return null;
}

export function sendBackUnconfirmedProfile(profile: TheirProfile): Record<string, never> {
  if (isUnconfirmedThere(profile)) {
    throw backToSignIn(EMAIL_UNCONFIRMED_THERE);
  }
  return {};
}

export const checkProfile: ValidateUserInfo = async ({ user, source }) => {
  const refusal = source.method === "oauth" ? await refuseProfile(user, source.action) : null;
  return refusal === null ? undefined : { error: refusal };
};

export async function answerSignUpAgain({ api, user, headers }: Recipient): Promise<void> {
  if (await startAgain(user.id, await findOpenedInvite(headers))) {
    await sendPasswordLink({ api, user, headers });
    return;
  }
  await sendEmail({
    to: user.email,
    subject: "You already have an account",
    text: "Someone tried to create an account with this email. If it was you, sign in instead, or choose Forgot password.",
  });
}

export async function sendConfirmation(recipient: Recipient, url: string): Promise<void> {
  const { user } = recipient;
  if (!(await hasPassword(user.id))) {
    runInBackground(sendPasswordLink(recipient));
    return;
  }
  runInBackground(
    sendEmail({
      to: user.email,
      subject: "Verify your email",
      text: `Finish creating your account: ${url}\nIf you didn't ask for this, don't open the link.`,
    }),
  );
}

export async function confirmThroughLink(recipient: Recipient): Promise<void> {
  const { user, headers } = recipient;
  sendBackUnless(await answerUnconfirmed(user.id));
  if (!(await hasPassword(user.id)) || !isKnownBrowser(user.email, headers)) {
    runInBackground(sendPasswordLink(recipient));
    throw backToSignIn(PASSWORD_NEEDED);
  }
  sendBackUnless(await confirmAccount(user.id, "password"));
}

function isUnconfirmedThere({ email, emailVerified }: TheirProfile): boolean {
  return hasText(email) && String(emailVerified) !== "true";
}

function sendBackUnless(answer: Confirmation): void {
  if (answer !== "yes") {
    throw backToSignIn(answer);
  }
}

function backToSignIn(code: string): APIError {
  return new APIError("FOUND", undefined, { location: `/login?error=${code}` });
}

async function refuseProfile({ id, email, emailVerified }: Profile, action: Action): Promise<string | null> {
  if (emailVerified !== true) {
    return EMAIL_UNCONFIRMED_THERE;
  }
  const database = await db();
  if (action === "create-user" || findPerson(database, String(id))?.isConfirmed === true) {
    return null;
  }
  const answer = answerNewcomer(database, { email: String(email), invite: null });
  return answer === "yes" ? null : answer;
}

async function hasPassword(userId: string): Promise<boolean> {
  const database = await db();
  const row = database.prepare("SELECT 1 FROM accounts WHERE userId = ? AND providerId = 'credential'").get(userId);
  return row !== undefined;
}

async function sendPasswordLink({ api, user, headers }: Recipient): Promise<void> {
  await api.requestPasswordReset({ body: { email: user.email, redirectTo: "/reset-password" }, headers });
}
