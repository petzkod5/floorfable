import { once } from "node:events";
import { createServer } from "node:net";

import { sql } from "kysely";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { closeDatabases, currentDatabase, transact } from "../../../server/current-database.ts";
import { holdAccessAlone } from "../../../server/locks.ts";
import { alterDatabase, tempDatabase } from "../../../test/database.ts";
import { fakeStorage, portOf } from "../../../test/fake-storage.ts";
import { GET as checkHealth } from "./route.ts";

const patience = vi.hoisted(() => ({ factor: 1 }));

vi.mock(import("../../../server/give-up-after.ts"), async (load) => {
  const { giveUpAfter } = await load();
  return {
    giveUpAfter: async <Result>(patienceMs: number, work: Promise<Result>, explain: () => Error) =>
      giveUpAfter(patienceMs * patience.factor, work, explain),
  };
});

vi.mock(import("../../../server/migrate.ts"), async (load) => {
  const { assertStillMigrated, ...others } = await load();
  return {
    ...others,
    assertStillMigrated: async (database) => {
      await sql`SET LOCAL statement_timeout = '15s'`.execute(database);
      await assertStillMigrated(database);
    },
  };
});

const storage = fakeStorage();
const temp = tempDatabase();
const WELL = { status: "ok", database: "ok", settings: "ok", storage: "ok", worker: "ok" };
const NO_DATABASE = { ...WELL, status: "failing", database: "failing", settings: "unknown", worker: "unknown" };
let time = 0;

async function ask(): Promise<{ status: number; body: unknown }> {
  const reply = await checkHealth();
  return { status: reply.status, body: await reply.json() };
}

async function askLater(): ReturnType<typeof ask> {
  time += 10_000;
  return ask();
}

async function change(statement: string): Promise<void> {
  await sql.raw(statement).execute(currentDatabase());
}

async function readLastCheck(): Promise<unknown> {
  return currentDatabase().selectFrom("settings").select("value").where("name", "=", "last_health_check").execute();
}

async function holdConnections(count: number): Promise<() => Promise<void>> {
  const { promise: isOver, resolve: end } = Promise.withResolvers<null>();
  const begun = Array.from({ length: count }, () => Promise.withResolvers<null>());
  const saves = begun.map(async ({ resolve }, index) =>
    transact(async () => {
      await (index === 0 ? holdAccessAlone() : sql`SELECT 1`.execute(currentDatabase()));
      await sql`UPDATE settings SET value = value WHERE name = 'sign_in' AND ${index === 0}`.execute(currentDatabase());
      resolve(null);
      await isOver;
    }),
  );
  await Promise.all(begun.map(async ({ promise }) => promise));
  return async () => {
    end(null);
    await Promise.all(saves);
  };
}

describe("asking whether people can use the app", () => {
  beforeEach(async () => {
    patience.factor = 5;
    vi.stubEnv("DATABASE_URL", temp.url);
    vi.spyOn(performance, "now").mockImplementation(() => time);
    vi.spyOn(console, "info").mockReturnValue();
    await sql`UPDATE worker_seen SET at = clock_timestamp()`.execute(currentDatabase());
  });

  afterEach(async () => {
    storage.problem = null;
    await closeDatabases();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each([
    {
      problem: "a table is missing",
      cause: async () => change("ALTER TABLE fables RENAME TO lost"),
      mend: async () => change("ALTER TABLE lost RENAME TO fables"),
      why: '"fables"',
    },
    {
      problem: "a migration has another name",
      cause: async () => change("UPDATE schema_migrations SET name = 'later' WHERE version = 1"),
      mend: async () => change("UPDATE schema_migrations SET name = 'initial' WHERE version = 1"),
      why: "newer",
    },
    {
      problem: "nothing can be written",
      cause: async () => alterDatabase("SET default_transaction_read_only = on"),
      mend: async () => alterDatabase("RESET default_transaction_read_only"),
      why: "read-only",
    },
    {
      problem: "there is no space for anything new",
      cause: async () => alterDatabase("SET temp_file_limit = 0"),
      mend: async () => alterDatabase("RESET temp_file_limit"),
      why: "temp_file_limit",
    },
  ])("says no while $problem, and logs why once", async ({ cause, mend, why }) => {
    const log = vi.spyOn(console, "error").mockReturnValue();
    await cause();
    const replies = [await askLater(), await askLater()];
    await mend();
    replies.push(await askLater());

    expect(replies).toStrictEqual([
      { status: 503, body: NO_DATABASE },
      { status: 503, body: NO_DATABASE },
      { status: 200, body: WELL },
    ]);
    expect(log.mock.calls).toStrictEqual([[expect.stringContaining(why)]]);
  });

  it("says no while a setting that people need is damaged", async () => {
    const log = vi.spyOn(console, "error").mockReturnValue();
    await change("UPDATE settings SET value = 'postgres://secret' WHERE name = 'new_accounts'");
    const reply = await askLater();
    await change("UPDATE settings SET value = 'invited' WHERE name = 'new_accounts'");

    expect(reply).toStrictEqual({ status: 503, body: { ...WELL, status: "failing", settings: "failing" } });
    expect(log.mock.calls).toStrictEqual([[expect.stringMatching(/^(?!.*secret).*new_accounts/u)]]);
  });

  it("still says yes without the storage and a worker, but names them", async () => {
    const log = vi.spyOn(console, "error").mockReturnValue();
    storage.problem = "away";
    await change("UPDATE worker_seen SET at = clock_timestamp() - interval '61 seconds'");

    await expect(askLater()).resolves.toStrictEqual({
      status: 200,
      body: { ...WELL, storage: "away", worker: "away" },
    });
    expect(log).toHaveBeenCalledTimes(2);
  });

  it("writes once for many callers, while a long save and an admin's change go on", async () => {
    const release = await holdConnections(8);
    const first = await askLater();
    const lastCheck = await readLastCheck();
    await Promise.all(Array.from({ length: 50 }, ask));
    const lastCheckOfMany = await readLastCheck();
    await release();

    expect(first).toStrictEqual({ status: 200, body: WELL });
    expect(lastCheckOfMany).toStrictEqual(lastCheck);
  });

  it("leaves the last connection to people, and says no when it gets none", async () => {
    patience.factor = 0.1;
    const log = vi.spyOn(console, "error").mockReturnValue();
    const release = await holdConnections(9);
    const asking = askLater();

    await expect(readLastCheck()).resolves.toHaveLength(1);

    const reply = await asking;
    await release();

    expect(reply).toStrictEqual({ status: 503, body: NO_DATABASE });
    expect(log.mock.calls).toStrictEqual([[expect.stringContaining("free connection")]]);
  });

  it("gives up on a database that never answers, tries it once for all, and names no address", async () => {
    patience.factor = 0.1;
    let connections = 0;
    const silent = createServer((socket) => {
      connections += 1;
      socket.on("error", () => {
        socket.destroy();
      });
    }).listen(0, "127.0.0.1");
    onTestFinished(() => {
      silent.close();
    });
    await once(silent, "listening");
    const log = vi.spyOn(console, "error").mockReturnValue();
    vi.stubEnv("DATABASE_URL", `postgres://somebody:secret@127.0.0.1:${portOf(silent)}/app`);
    const replies = await Promise.all([askLater(), ask(), ask()]);

    expect(replies).toStrictEqual(replies.map(() => ({ status: 503, body: NO_DATABASE })));
    expect(connections).toBe(1);
    expect(log.mock.calls).toStrictEqual([[expect.not.stringMatching(/secret|somebody|127\.0/u)]]);
  });
});
