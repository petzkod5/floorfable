import type { JoinRefusal } from "./access-rules.ts";
import { hasText } from "./has-text.ts";
import { NO_ANSWER } from "./no-answer.ts";

export const MIN_PASSWORD = 8;
export const MAX_PASSWORD = 200;
export const LOCKED_OUT = "LOCKED_OUT";
export const BLOCKED = "BLOCKED";
export const PAUSED = "PAUSED";
export const BUSY = "BUSY";
export const EMAIL_UNAVAILABLE = "EMAIL_UNAVAILABLE";
export const PASSWORD_NEEDED = "PASSWORD_NEEDED";
export const EMAIL_UNCONFIRMED_THERE = "EMAIL_UNCONFIRMED_THERE";
export const EMAIL_UNUSABLE = "EMAIL_UNUSABLE";

export type AuthFailure = { code?: string | undefined; status?: number | undefined };

const EXPIRED_LINK = "That link has expired or was already used. Ask for a new one.";

const CANCELLED = "Signing in was cancelled.";

const INTERRUPTED = "That took too long or was interrupted. Try signing in again.";

export const JOIN_REFUSALS: Record<JoinRefusal, { title: string; text: string }> = {
  PAUSED: {
    title: "Sign-in is paused",
    text: "Please try again later.",
  },
  INVITE_ONLY: {
    title: "Floorfable is in Alpha and is invite-only",
    text: "If someone invited you, open the link in their email.",
  },
  INVITE_EXPIRED: {
    title: "This invite has expired",
    text: "Invites work for 24 hours. Ask the person who invited you for a new one.",
  },
  INVITE_USED: {
    title: "This invite was already used",
    text: "Each invite makes one account. If it was yours, sign in. Otherwise, ask for a new one.",
  },
  INVITE_REPLACED: {
    title: "There's a newer invite for you",
    text: "This one doesn't work any more. Open the link in the newest email.",
  },
  INVITE_CANCELLED: {
    title: "This invite was cancelled",
    text: "It doesn't work any more. Ask the person who invited you for a new one.",
  },
  CLOSED: {
    title: "Floorfable isn't taking new accounts right now",
    text: "If you already have an account, you can still sign in.",
  },
};

const MESSAGES = new Map([
  ...Object.entries(JOIN_REFUSALS).map(([code, { title, text }]) => [code, `${title}. ${text}`] as const),
  ["INVALID_EMAIL_OR_PASSWORD", "That email and password don't match."],
  [
    BLOCKED,
    "This account is blocked. A new password won't change that. If someone invited you, ask that person for help.",
  ],
  ["INVALID_EMAIL", "Enter a valid email address."],
  ["PASSWORD_TOO_SHORT", `Use a password of at least ${MIN_PASSWORD} characters.`],
  ["PASSWORD_TOO_LONG", "That password is too long."],
  [LOCKED_OUT, "Too many wrong passwords for that email. Wait 15 minutes, then try again."],
  [EMAIL_UNAVAILABLE, "Email isn't set up here yet, so this can't be done with an email address."],
  [BUSY, "Floorfable is busy right now. Try again in a moment."],
  ["INVALID_TOKEN", EXPIRED_LINK],
  ["TOKEN_EXPIRED", EXPIRED_LINK],
  ["USER_NOT_FOUND", EXPIRED_LINK],
  [
    "account_not_linked",
    "There's already an account with that email. Sign in the way you did before. If you can't, or didn't make it, choose Forgot password to take it over.",
  ],
  ["state_mismatch", INTERRUPTED],
  ["state_invalid", INTERRUPTED],
  ["state_not_found", INTERRUPTED],
  ["access_denied", CANCELLED],
  ["user_cancelled_authorize", CANCELLED],
  [
    EMAIL_UNCONFIRMED_THERE,
    "That service hasn't confirmed your email address. Confirm it there, then try again, or sign up here with your email.",
  ],
  [EMAIL_UNUSABLE, "That service shared an email address that Floorfable can't use. Sign up here with another one."],
  ["email_not_found", "That service didn't share an email address, which an account needs."],
]);

export function explainAuthFailure({ code, status }: AuthFailure): string {
  const known = MESSAGES.get(code ?? "");
  if (known !== undefined) {
    return known;
  }
  if (status === 429) {
    return "Too many tries in a row. Wait a minute, then try again.";
  }
  if (status === 0) {
    return NO_ANSWER;
  }
  return "Something went wrong while signing in. Try again.";
}

export function explainErrorCode(code: string | null): string | null {
  return hasText(code) ? explainAuthFailure({ code }) : null;
}
