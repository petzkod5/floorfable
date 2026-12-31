import { sql } from "kysely";
import { z } from "zod";

import { newAccountsSchema } from "../lib/access-rules.ts";
import type { AccessSettings, NewAccounts } from "../lib/access-rules.ts";
import { currentDatabase } from "./current-database.ts";

const savedSchema = z.object({ new_accounts: newAccountsSchema, sign_in: z.enum(["on", "off"]) });
type Saved = z.infer<typeof savedSchema>;

export const ALL_SETTINGS = sql`(SELECT json_object_agg(name, value) FROM settings)`;

export async function readSettings(): Promise<AccessSettings> {
  const rows = await currentDatabase().selectFrom("settings").select(["name", "value"]).execute();
  return toSettings(Object.fromEntries(rows.map(({ name, value }) => [name, value])));
}

export function toSettings(rows: unknown): AccessSettings {
  const saved = savedSchema.parse(rows);
  return { newAccounts: saved.new_accounts, isSignInOn: saved.sign_in === "on" };
}

export async function saveNewAccounts(newAccounts: NewAccounts): Promise<void> {
  await save("new_accounts", newAccounts);
}

export async function saveSignIn(signIn: Saved["sign_in"]): Promise<void> {
  await save("sign_in", signIn);
}

async function save(name: keyof Saved, value: string): Promise<void> {
  await currentDatabase().updateTable("settings").set({ value }).where("name", "=", name).execute();
}
