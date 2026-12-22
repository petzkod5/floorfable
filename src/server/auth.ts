import type { DatabaseSync } from "node:sqlite";

import { betterAuth } from "better-auth";
import type { Auth, BetterAuthOptions } from "better-auth";
import { genericOAuth } from "better-auth/plugins";

import type { User } from "../lib/user.ts";
import { findAuthAddress } from "./auth-address.ts";
import { afterAuth, beforeAuth } from "./auth-guards.ts";
import { advanced, emailAndPassword, emailVerification, tables } from "./auth-options.ts";
import { db } from "./db.ts";
import { findProviders, trustedOrigins } from "./providers.ts";

type MadeAuth = { made: Promise<Auth>; madeAt: number };

const LIFETIME_MS = 24 * 60 * 60_000;
const auths = new WeakMap<DatabaseSync, MadeAuth>();

export async function auth(): Promise<Auth> {
  const database = await db();
  const known = auths.get(database);
  if (known && Date.now() - known.madeAt < LIFETIME_MS) {
    return known.made;
  }
  const made = createAuth(database);
  auths.set(database, { made, madeAt: Date.now() });
  try {
    return await made;
  } catch (error) {
    auths.delete(database);
    throw error;
  }
}

export async function currentUser(headers: Headers): Promise<User | null> {
  const { api } = await auth();
  const session = await api.getSession({ headers });
  return session && { id: session.user.id, email: session.user.email };
}

async function createAuth(database: DatabaseSync): Promise<Auth> {
  const providers = findProviders();
  const socialProviders: NonNullable<BetterAuthOptions["socialProviders"]> = {};
  for (const { social } of providers) {
    Object.assign(socialProviders, social);
  }
  const options: BetterAuthOptions = {
    ...tables,
    ...(await findAuthAddress()),
    database,
    emailAndPassword,
    emailVerification,
    socialProviders,
    trustedOrigins: trustedOrigins(providers),
    hooks: { before: beforeAuth, after: afterAuth },
    advanced: advanced(),
    onAPIError: { errorURL: "/login" },
    plugins: [genericOAuth({ config: providers.flatMap(({ oidc }) => oidc ?? []) })],
  };
  return betterAuth(options);
}
