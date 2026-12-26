import { exit } from "node:process";

import { currentDatabase } from "./current-database.ts";
import { assertMigrated } from "./migrate.ts";

export async function stopIfRefused(problem: string, check: () => void | Promise<void>): Promise<void> {
  try {
    await check();
  } catch (error) {
    console.error(problem, error);
    exit(1);
  }
}

export async function stopUnlessMigrated(): Promise<void> {
  await stopIfRefused("Floorfable can't start with the database in DATABASE_URL:", async () =>
    assertMigrated(currentDatabase()),
  );
}
