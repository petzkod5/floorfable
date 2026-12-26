import { z } from "zod";

import { newAccountsSchema } from "../lib/access-rules.ts";
import type { AccessSettings, NewAccounts } from "../lib/access-rules.ts";
import { currentDatabase } from "./current-database.ts";

const savedSchema = z.object({ new_accounts: newAccountsSchema, sign_in: z.enum(["on", "off"]) });
type Saved = z.infer<typeof savedSchema>;

export async function readSettings(): Promise<AccessSettings> {
  const rows = await currentDatabase().selectFrom("settings").select(["name", "value"]).execute();
  const saved = savedSchema.parse(Object.fromEntries(rows.map(({ name, value }) => [name, value])));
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
