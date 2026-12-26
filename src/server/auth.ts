import { betterAuth } from "better-auth";
import type { Auth, BetterAuthOptions } from "better-auth";
import { genericOAuth } from "better-auth/plugins";

import type { User } from "../lib/user.ts";
import { findAuthAddress } from "./auth-address.ts";
import { afterAuth, beforeAuth } from "./auth-guards.ts";
import { advanced, emailAndPassword, emailVerification, tables } from "./auth-options.ts";
import { authPool, rememberFirstSteps } from "./auth-transactions.ts";
import type { Database } from "./database.ts";
import { letIn } from "./people.ts";
import { findProviders, trustedOrigins } from "./providers.ts";
import { checkSmtpSettings } from "./smtp-settings.ts";
import { checkSuperAdmins } from "./super-admins.ts";
import { prepareTestAccount } from "./test-account.ts";
import { answerSignUpAgain, confirmThroughLink, sendConfirmation } from "./unconfirmed-accounts.ts";

export type SignedIn = { user: User; sessionId: string };

const auths = new WeakMap<Database, Promise<Auth>>();

export async function auth(): Promise<Auth> {
  const database = authPool();
  const made = auths.get(database) ?? createAuth(database);
  auths.set(database, made);
  try {
    return await made;
  } catch (error) {
    auths.delete(database);
    throw error;
  }
}

export async function currentUser(headers: Headers): Promise<User | null> {
  const signedIn = await currentSession(headers);
  return signedIn?.user ?? null;
}

export async function currentSession(headers: Headers): Promise<SignedIn | null> {
  const { api } = await auth();
  const session = await api.getSession({ headers });
  if (!session) {
    return null;
  }
  const user = await letIn(session.user.id);
  return typeof user === "string" ? null : { user, sessionId: session.session.id };
}

async function createAuth(database: Database): Promise<Auth> {
  checkSmtpSettings();
  checkSuperAdmins();
  await prepareTestAccount();
  const providers = findProviders();
  const socialProviders: NonNullable<BetterAuthOptions["socialProviders"]> = {};
  for (const { social } of providers) {
    Object.assign(socialProviders, social);
  }
  const made: Auth = betterAuth<BetterAuthOptions>({
    ...tables,
    ...(await findAuthAddress()),
    database: { db: database, type: "postgres", transaction: true },
    emailAndPassword: {
      ...emailAndPassword,
      onExistingUserSignUp: async ({ user }, request) =>
        answerSignUpAgain({ api: made.api, user, headers: new Headers(request?.headers) }),
    },
    emailVerification: {
      ...emailVerification,
      sendVerificationEmail: async ({ user, url }, request) =>
        sendConfirmation({ api: made.api, user, headers: new Headers(request?.headers) }, url),
      beforeEmailVerification: async (user, request) =>
        confirmThroughLink({ api: made.api, user, headers: new Headers(request?.headers) }),
    },
    socialProviders,
    trustedOrigins: trustedOrigins(providers),
    hooks: { before: beforeAuth, after: afterAuth },
    advanced: advanced(),
    onAPIError: { errorURL: "/login" },
    plugins: [genericOAuth({ config: providers.flatMap(({ oidc }) => oidc ?? []) })],
  });
  await made.$context;
  return { ...made, handler: rememberFirstSteps(made.handler) };
}
