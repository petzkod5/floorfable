import { tmpdir } from "node:os";
import { argv } from "node:process";

import { fetchBackup } from "../src/server/backup/fetch-backup.ts";
import { stopIfRefused } from "../src/server/stop-if-refused.ts";

const wanted = argv[2] ?? null;
await stopIfRefused("The backup couldn't be fetched:", async () => {
  const { takenAt, listed, fetched } = await fetchBackup(tmpdir(), wanted);
  console.info(`Fetched the backup of ${takenAt.toISOString()} with ${fetched} of ${listed} pictures.`);
});
