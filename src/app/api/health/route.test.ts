import { afterEach, describe, expect, it, vi } from "vitest";

import { closeDatabases } from "../../../server/current-database.ts";
import { GET as checkHealth } from "./route.ts";

describe("asking whether the app is healthy", () => {
  afterEach(async () => {
    await closeDatabases();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("says no when the database can't be opened, without giving the reason away", async () => {
    vi.stubEnv("DATABASE_URL", "postgres://nobody@127.0.0.1:1/nowhere");
    const log = vi.spyOn(console, "error").mockReturnValue();
    const reply = await checkHealth();

    expect(reply.status).toBe(503);
    await expect(reply.json()).resolves.toStrictEqual({ error: "Floorfable can't use its database." });
    expect(log).toHaveBeenCalledOnce();
  });
});
