import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { newAccountsSchema } from "../lib/access-rules.ts";
import type { AccessSettings, NewAccounts } from "../lib/access-rules.ts";

const savedSchema = z.object({ new_accounts: newAccountsSchema, sign_in: z.enum(["on", "off"]) });
type Saved = z.infer<typeof savedSchema>;

export function readSettings(database: DatabaseSync): AccessSettings {
  const rows = database.prepare("SELECT name, value FROM settings").all();
  const saved = savedSchema.parse(Object.fromEntries(rows.map(({ name, value }) => [String(name), value])));
  return { newAccounts: saved.new_accounts, isSignInOn: saved.sign_in === "on" };
}

export function saveNewAccounts(database: DatabaseSync, newAccounts: NewAccounts): void {
  save(database, "new_accounts", newAccounts);
}

export function saveSignIn(database: DatabaseSync, signIn: Saved["sign_in"]): void {
  save(database, "sign_in", signIn);
}

function save(database: DatabaseSync, name: keyof Saved, value: string): void {
  database.prepare("UPDATE settings SET value = ? WHERE name = ?").run(value, name);
}
