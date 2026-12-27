import { exit } from "node:process";

import { requireSetting } from "./env.ts";
import { assertDatabaseMigrated } from "./migrate.ts";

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
    assertDatabaseMigrated(requireSetting("DATABASE_URL")),
  );
}
