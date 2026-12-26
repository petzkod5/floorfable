import { requireSetting } from "../src/server/env.ts";
import { migrateDatabase } from "../src/server/migrate.ts";
import { readStorageSettings } from "../src/server/storage-settings.ts";
import { createBucket } from "../src/server/storage.ts";

const databaseAddress = requireSetting("DATABASE_URL");
await createBucket(readStorageSettings());
console.info("The bucket for pictures is there.");
const applied = await migrateDatabase(databaseAddress);
console.info(applied.length > 0 ? `Applied ${applied.join(", ")}.` : "The database is up to date.");
