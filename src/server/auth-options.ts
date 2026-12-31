import type { BetterAuthOptions } from "better-auth";

import { MAX_PASSWORD, MIN_PASSWORD } from "../lib/auth-messages.ts";
import { endConnectionsOf } from "./apps/connections.ts";
import { runInBackground } from "./background.ts";
import { admitNewUser, hasJustJoined } from "./join-guards.ts";
import { forgetCounts, PASSWORD_LINK_SECONDS } from "./lockout.ts";
import { emailPasswordChanged, emailPasswordLink } from "./password-emails.ts";
import { checkInTurn, hashOnce } from "./password-turns.ts";
import { admitToSignIn } from "./sign-in-guard.ts";
import { storedIdentifier } from "./stored-identifier.ts";
import { checkProfile } from "./unconfirmed-accounts.ts";
import { findVisitorAddress } from "./visitor-address.ts";

const SESSION_SECONDS = 30 * 24 * 60 * 60;

const WITHOUT_KEYS = Promise.resolve({
  data: {
    accessToken: null,
    refreshToken: null,
    idToken: null,
    accessTokenExpiresAt: null,
    refreshTokenExpiresAt: null,
  },
});

export const tables = {
  user: { modelName: "users", validateUserInfo: checkProfile },
  session: { modelName: "sessions", expiresIn: SESSION_SECONDS, disableSessionRefresh: true },
  verification: { modelName: "verifications", storeIdentifier: { hash: storedIdentifier } },
  account: { modelName: "accounts", updateAccountOnSignIn: false },
  rateLimit: {
    enabled: true,
    storage: "database",
    modelName: "rate_limits",
    customRules: { "/reset-password/*": false },
  },
  databaseHooks: {
    user: { create: { before: admitNewUser } },
    session: { create: { before: admitToSignIn } },
    account: { create: { before: async () => WITHOUT_KEYS } },
  },
} satisfies BetterAuthOptions;

export const emailAndPassword = {
  enabled: true,
  requireEmailVerification: true,
  minPasswordLength: MIN_PASSWORD,
  maxPasswordLength: MAX_PASSWORD,
  revokeSessionsOnPasswordReset: true,
  resetPasswordTokenExpiresIn: PASSWORD_LINK_SECONDS,
  password: { hash: hashOnce, verify: async ({ password, hash }) => checkInTurn(password, hash) },
  sendResetPassword: async ({ user, url }) => emailPasswordLink(user, url),
  onPasswordReset: async ({ user }, request) => {
    await forgetCounts(user.email);
    await endConnectionsOf([user.id]);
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
    database: { joins: true },
    ipAddress: findVisitorAddress(),
    backgroundTasks: {
      handler: (task) => {
        runInBackground(async () => task);
      },
    },
  };
}
