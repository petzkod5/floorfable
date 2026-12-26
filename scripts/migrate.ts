import { requireSetting } from "../src/server/env.ts";
import { migrateDatabase } from "../src/server/migrate.ts";

const applied = await migrateDatabase(requireSetting("DATABASE_URL"));
console.info(applied.length > 0 ? `Applied ${applied.join(", ")}.` : "The database is up to date.");
