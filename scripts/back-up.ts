import { tmpdir } from "node:os";

import { backUp } from "../src/server/backup/back-up.ts";
import { closeDatabases } from "../src/server/current-database.ts";
import { stopIfRefused, stopUnlessMigrated } from "../src/server/stop-if-refused.ts";

await stopUnlessMigrated();
await stopIfRefused("No backup was made:", async () => {
  const { takenAt, pictures } = await backUp(tmpdir());
  console.info(`The backup of ${takenAt.toISOString()} is good. It has ${pictures.length} pictures.`);
});
await closeDatabases();
