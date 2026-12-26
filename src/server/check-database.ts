import { currentDatabase } from "./current-database.ts";
import { assertMigrated } from "./migrate.ts";

export async function checkDatabase(): Promise<void> {
  await assertMigrated(currentDatabase());
}
