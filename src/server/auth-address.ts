import { randomBytes } from "node:crypto";

import type { BetterAuthOptions } from "better-auth";

import { currentDatabase } from "./current-database.ts";
import { findSetting, isProduction } from "./env.ts";

type AuthAddress = { baseURL: NonNullable<BetterAuthOptions["baseURL"]>; secret: string };

const OWN_COMPUTER = ["localhost", "localhost:*", "127.0.0.1", "127.0.0.1:*"];
const OWN_HOSTNAMES = new Set(["localhost", "127.0.0.1"]);
const MIN_SECRET = 32;
const DEVELOPMENT_SECRET = "development_secret";

export async function findAuthAddress(): Promise<AuthAddress> {
  checkAuthAddress();
  const address = findSetting("BETTER_AUTH_URL");
  const secret = findSetting("BETTER_AUTH_SECRET");
  return {
    baseURL: address ?? { allowedHosts: OWN_COMPUTER, protocol: "http", fallback: "http://localhost:3000" },
    secret: secret ?? (await developmentSecret()),
  };
}

export function checkAuthAddress(): void {
  const secret = findSetting("BETTER_AUTH_SECRET");
  if (isProduction()) {
    checkForProduction(findSetting("BETTER_AUTH_URL"), secret);
  }
  if (secret !== null && secret.length < MIN_SECRET) {
    throw new Error(`BETTER_AUTH_SECRET needs at least ${MIN_SECRET} characters. Make one: openssl rand -base64 32`);
  }
}

export function findSiteAddress(): URL | null {
  const address = findSetting("BETTER_AUTH_URL");
  return address !== null && URL.canParse(address) ? new URL("/", address) : null;
}

function checkForProduction(address: string | null, secret: string | null): void {
  if (address === null || secret === null) {
    throw new Error("Set BETTER_AUTH_URL and BETTER_AUTH_SECRET before running in production. See .env.example.");
  }
  if (!isPrivateOnTheWay(address)) {
    throw new Error("BETTER_AUTH_URL must start with https://, or passwords and sessions could be read on the way.");
  }
}

function isPrivateOnTheWay(address: string): boolean {
  if (!URL.canParse(address)) {
    return false;
  }
  const { protocol, hostname } = new URL(address);
  return protocol === "https:" || (protocol === "http:" && OWN_HOSTNAMES.has(hostname));
}

async function developmentSecret(): Promise<string> {
  const database = currentDatabase();
  const value = randomBytes(32).toString("base64url");
  await database
    .insertInto("settings")
    .values({ name: DEVELOPMENT_SECRET, value })
    .onConflict((conflict) => conflict.column("name").doNothing())
    .execute();
  const saved = await database
    .selectFrom("settings")
    .select("value")
    .where("name", "=", DEVELOPMENT_SECRET)
    .executeTakeFirstOrThrow();
  return saved.value;
}
