import { tmpdir } from "node:os";

import { backUp } from "../src/server/backup/back-up.ts";
import { closeDatabases } from "../src/server/current-database.ts";
import { stopIfRefused, stopUnlessMigrated } from "../src/server/stop-if-refused.ts";

await stopUnlessMigrated();
await stopIfRefused("No backup was made:", async () => {
  const { list, problemWithOld } = await backUp(tmpdir());
  const { takenAt, pictures } = list;
  console.info(`The backup of ${takenAt.toISOString()} is good. It has ${pictures.length} pictures.`);
  if (problemWithOld) {
    console.error("The new backup is good, but the next one has to delete the old ones:", problemWithOld);
  }
});
await closeDatabases();
