import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

import type { TestAccount } from "../lib/test-account.ts";
import { findSetting, isDevelopment } from "./env.ts";
import { hashPassword } from "./passwords.ts";

const TEST_ACCOUNT: TestAccount = { username: "dev", password: "dev", email: "dev@floorfable.test" };

export function findTestAccount(): TestAccount | null {
  return isDevelopment() && findSetting("FLOORFABLE_TEST_ACCOUNT") !== "off" ? TEST_ACCOUNT : null;
}

export async function prepareTestAccount(database: DatabaseSync): Promise<void> {
  const account = findTestAccount();
  if (account) {
    openTestAccount(database, account.email, await hashPassword(account.password));
  } else {
    closeTestAccount(database);
  }
}

function openTestAccount(database: DatabaseSync, email: string, passwordHash: string): void {
  const now = new Date().toISOString();
  database
    .prepare(
      `INSERT INTO users (id, name, email, emailVerified, createdAt, updatedAt) VALUES (?, ?, ?, 1, ?, ?)
       ON CONFLICT (email) DO UPDATE SET emailVerified = 1`,
    )
    .run(randomUUID(), TEST_ACCOUNT.username, email, now, now);
  dropCredentials(database);
  database
    .prepare(
      `INSERT INTO accounts (id, accountId, providerId, userId, password, createdAt, updatedAt)
       SELECT ?, id, 'credential', id, ?, ?, ? FROM users WHERE email = ?`,
    )
    .run(randomUUID(), passwordHash, now, now, email);
}

function closeTestAccount(database: DatabaseSync): void {
  dropCredentials(database);
  database
    .prepare("DELETE FROM sessions WHERE userId IN (SELECT id FROM users WHERE email = ?)")
    .run(TEST_ACCOUNT.email);
}

function dropCredentials(database: DatabaseSync): void {
  database
    .prepare("DELETE FROM accounts WHERE userId IN (SELECT id FROM users WHERE email = ?)")
    .run(TEST_ACCOUNT.email);
}
