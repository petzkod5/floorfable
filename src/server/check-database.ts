import { exit } from "node:process";

import { currentDatabase } from "./current-database.ts";
import { assertMigrated } from "./migrate.ts";

export async function stopWithoutDatabase(): Promise<void> {
  try {
    await assertMigrated(currentDatabase());
  } catch (error) {
    console.error("Floorfable can't start with this database:", error);
    exit(1);
  }
}
