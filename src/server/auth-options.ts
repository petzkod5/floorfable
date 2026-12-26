import type { BetterAuthOptions } from "better-auth";

import { MAX_PASSWORD, MIN_PASSWORD } from "../lib/auth-messages.ts";
import { runInBackground } from "./background.ts";
import { admitNewUser, hasJustJoined } from "./join-guards.ts";
import { forgetCounts, PASSWORD_LINK_SECONDS } from "./lockout.ts";
import { emailPasswordChanged, emailPasswordLink } from "./password-emails.ts";
import { checkPassword, hashPassword } from "./passwords.ts";
import { admitToSignIn } from "./sign-in-guard.ts";
import { checkProfile } from "./unconfirmed-accounts.ts";
import { findVisitorAddress } from "./visitor-address.ts";

const SESSION_SECONDS = 30 * 24 * 60 * 60;

export const tables = {
  user: { modelName: "users", validateUserInfo: checkProfile },
  session: { modelName: "sessions", expiresIn: SESSION_SECONDS, disableSessionRefresh: true },
  verification: { modelName: "verifications" },
  account: { modelName: "accounts", encryptOAuthTokens: true },
  rateLimit: {
    enabled: true,
    storage: "database",
    modelName: "rate_limits",
    customRules: { "/reset-password/*": false },
  },
  databaseHooks: {
    user: { create: { before: admitNewUser } },
    session: { create: { before: admitToSignIn } },
  },
} satisfies BetterAuthOptions;

export const emailAndPassword = {
  enabled: true,
  requireEmailVerification: true,
  minPasswordLength: MIN_PASSWORD,
  maxPasswordLength: MAX_PASSWORD,
  revokeSessionsOnPasswordReset: true,
  resetPasswordTokenExpiresIn: PASSWORD_LINK_SECONDS,
  password: { hash: hashPassword, verify: async ({ password, hash }) => checkPassword(password, hash) },
  sendResetPassword: async ({ user, url }) => emailPasswordLink(user, url),
  onPasswordReset: async ({ user }, request) => {
    await forgetCounts(user.email);
    runInBackground(async () => emailPasswordChanged({ to: user.email, hasJustJoined: hasJustJoined(request) }));
  },
} satisfies BetterAuthOptions["emailAndPassword"];

export const emailVerification = {
  autoSignInAfterVerification: true,
  sendOnSignIn: true,
} satisfies BetterAuthOptions["emailVerification"];

export function advanced(): NonNullable<BetterAuthOptions["advanced"]> {
  return {
    disableOriginCheck: false,
    ipAddress: findVisitorAddress(),
    backgroundTasks: {
      handler: (task) => {
        runInBackground(async () => task);
      },
    },
  };
}
