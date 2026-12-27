import { finishBackground } from "../src/server/background.ts";
import { prepareRestored } from "../src/server/backup/prepare-restored.ts";
import { closeDatabases } from "../src/server/current-database.ts";
import { stopIfRefused } from "../src/server/stop-if-refused.ts";

await stopIfRefused("The database couldn't be prepared:", async () => {
  const missing = await prepareRestored();
  console.info("The database is ready. Floorfable can start.");
  for (const { key, usedIn } of missing) {
    console.error(`The picture ${key} is missing or has the wrong size. Used in ${usedIn}.`);
  }
  if (missing.length > 0) {
    console.error(`Pictures missing: ${missing.length}. The homes open, but without these pictures.`);
    process.exitCode = 1;
  }
});
await finishBackground();
await closeDatabases();
