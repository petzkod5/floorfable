import { z } from "zod";

import { findList, isProduction } from "./env.ts";
import { findTestAccount } from "./test-account.ts";

const WARNED = Symbol.for("floorfable.warned-without-super-admins");
const emailSchema = z.email();

export function findSuperAdmins(): string[] {
  const entries = findList("ADMIN_EMAILS");
  const damaged = entries.filter((entry) => !emailSchema.safeParse(entry).success);
  if (damaged.length > 0) {
    throw new Error(`ADMIN_EMAILS takes email addresses separated by commas. These aren't: ${damaged.join(", ")}.`);
  }
  const testAccount = findTestAccount();
  return [...entries, ...(testAccount ? [testAccount.email] : [])].map((email) => email.toLowerCase());
}

export function checkSuperAdmins(): void {
  if (findSuperAdmins().length > 0 || !isProduction() || Reflect.has(globalThis, WARNED)) {
    return;
  }
  Reflect.set(globalThis, WARNED, true);
  console.warn("ADMIN_EMAILS is empty, so nobody can open Admin or let people in. Set it to your own email address.");
}
