import { argv } from "node:process";

import { checkBackup } from "../src/server/backup/fetch-backup.ts";
import { stopIfRefused } from "../src/server/stop-if-refused.ts";

const wanted = argv[2] ?? null;
await stopIfRefused("The backup couldn't be opened as a whole:", async () => {
  const { takenAt, pictures } = await checkBackup(wanted);
  console.info(`The backup of ${takenAt.toISOString()} can be opened, with all of its ${pictures.length} pictures.`);
});
