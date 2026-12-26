import { randomUUID } from "node:crypto";

import type { TestAccount } from "../lib/test-account.ts";
import { currentDatabase, transact } from "./current-database.ts";
import { findSetting, isDevelopment } from "./env.ts";
import { holdJoining } from "./locks.ts";
import { hashPassword } from "./passwords.ts";

const TEST_ACCOUNT: TestAccount = { username: "dev", password: "dev", email: "dev@floorfable.test" };

export function findTestAccount(): TestAccount | null {
  return isDevelopment() && findSetting("FLOORFABLE_TEST_ACCOUNT") !== "off" ? TEST_ACCOUNT : null;
}

export async function prepareTestAccount(): Promise<void> {
  const account = findTestAccount();
  const password = account && (await hashPassword(account.password));
  await transact(async () => {
    await holdJoining({ email: TEST_ACCOUNT.email, inviteId: null });
    await (password === null ? closeTestAccount() : openTestAccount(password));
  });
}

async function openTestAccount(password: string): Promise<void> {
  const database = currentDatabase();
  const { username: name, email } = TEST_ACCOUNT;
  const { id } = await database
    .insertInto("users")
    .values({ id: randomUUID(), name, email, emailVerified: true })
    .onConflict((conflict) => conflict.column("email").doUpdateSet({ emailVerified: true }))
    .returning("id")
    .executeTakeFirstOrThrow();
  await database.deleteFrom("accounts").where("userId", "=", id).execute();
  await database
    .insertInto("accounts")
    .values({
      id: randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password,
      updatedAt: new Date(),
    })
    .execute();
}

async function closeTestAccount(): Promise<void> {
  const database = currentDatabase();
  const account = database.selectFrom("users").select("id").where("email", "=", TEST_ACCOUNT.email);
  await database.deleteFrom("accounts").where("userId", "in", account).execute();
  await database.deleteFrom("sessions").where("userId", "in", account).execute();
}
