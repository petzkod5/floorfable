import { migrateDatabase } from "../../src/server/migrate.ts";
import { nameCheckout } from "./checkout.ts";
import { runApp } from "./run-app.ts";
import { prepareServers } from "./servers.ts";
import type { Settings } from "./servers.ts";
import { startServers } from "./start-servers.ts";

const settings = await prepare();
if (settings) {
  await runApp(settings);
} else {
  process.exitCode = 1;
}

async function prepare(): Promise<Settings | null> {
  const name = nameCheckout();
  try {
    await startServers();
    const prepared = await prepareServers(name);
    await migrate(name, prepared.DATABASE_URL);
    return prepared;
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    return null;
  }
}

async function migrate(name: string, address: string): Promise<void> {
  try {
    await migrateDatabase(address);
  } catch (error) {
    console.error(`The database "${name}", which belongs to this checkout, couldn't be migrated.`);
    throw error;
  }
}
