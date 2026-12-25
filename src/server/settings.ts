import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { newAccountsSchema } from "../lib/access-rules.ts";
import type { AccessSettings, NewAccounts } from "../lib/access-rules.ts";

const rowSchema = z.object({ value: newAccountsSchema });

export function readSettings(database: DatabaseSync): AccessSettings {
  const row = database.prepare("SELECT value FROM settings WHERE name = 'new_accounts'").get();
  return { newAccounts: rowSchema.parse(row).value };
}

export function saveNewAccounts(database: DatabaseSync, newAccounts: NewAccounts): void {
  database.prepare("UPDATE settings SET value = ? WHERE name = 'new_accounts'").run(newAccounts);
}
