import { exit } from "node:process";

import { checkSettings } from "./check-settings.ts";
import { currentDatabase } from "./current-database.ts";
import { isProduction } from "./env.ts";
import { assertMigrated } from "./migrate.ts";

export async function stopUnlessReady(): Promise<void> {
  if (isProduction()) {
    await stopIfRefused("Floorfable can't start with these settings:", checkSettings);
  }
  await stopIfRefused("Floorfable can't start with the database in DATABASE_URL:", async () =>
    assertMigrated(currentDatabase()),
  );
}

async function stopIfRefused(problem: string, check: () => void | Promise<void>): Promise<void> {
  try {
    await check();
  } catch (error) {
    console.error(problem, error);
    exit(1);
  }
}
