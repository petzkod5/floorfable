import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { debuglog } from "node:util";

import EmbeddedPostgres from "embedded-postgres";

import { migrateDatabase } from "../src/server/migrate.ts";

const USER = "floorfable";
const CLUSTER = ["--encoding=UTF8", "--locale=C", "--locale-provider=builtin", "--builtin-locale=C.UTF-8", "--no-sync"];
const SERVER = {
  listen_addresses: "127.0.0.1",
  max_connections: "300",
  fsync: "off",
  synchronous_commit: "off",
  full_page_writes: "off",
  wal_level: "minimal",
  max_wal_senders: "0",
  max_wal_size: "64MB",
  min_wal_size: "32MB",
};

const debug = debuglog("test-postgres");
const folder = await mkdtemp(path.join(tmpdir(), "floorfable-postgres-"));
try {
  await serveUntilAlone();
} finally {
  await rm(folder, { recursive: true, force: true });
}

async function serveUntilAlone(): Promise<void> {
  const port = await findFreePort();
  const password = randomUUID();
  const postgres = new EmbeddedPostgres({
    databaseDir: folder,
    port,
    user: USER,
    password,
    autoRehydrateSymlinks: true,
    initdbFlags: CLUSTER,
    postgresFlags: Object.entries(SERVER).flatMap(([name, value]) => ["-c", `${name}=${value}`]),
    onLog: (line) => {
      debug("%s", line);
    },
  });
  await postgres.initialise();
  await postgres.start();
  try {
    await postgres.createDatabase("migrated");
    await migrateDatabase(`postgres://${USER}:${password}@127.0.0.1:${port}/migrated`);
    console.info(`postgres://${USER}:${password}@127.0.0.1:${port}/postgres`);
    await once(process.stdin.resume(), "end");
  } finally {
    await postgres.stop();
  }
}

async function findFreePort(): Promise<number> {
  const probe = createServer().listen(0, "127.0.0.1");
  await once(probe, "listening");
  const address = probe.address();
  probe.close();
  await once(probe, "close");
  if (address === null || typeof address === "string") {
    throw new Error("The test database has no port to listen on.");
  }
  return address.port;
}
