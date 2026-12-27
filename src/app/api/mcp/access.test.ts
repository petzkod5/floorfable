import { sql } from "kysely";
import { describe, expect, it } from "vitest";

import { connectedAppsReplySchema } from "../../../lib/connected-apps.ts";
import { currentDatabase } from "../../../server/current-database.ts";
import { MOST_CALLS } from "../../../server/mcp/count-call.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { bearer, connect, knock, refresh, register, send, toolsOf, callTool } from "../../../test/apps.ts";
import { read, revisionOf, save, titles, withId } from "../../../test/fables.ts";
import { boss, idOf, offerPeople, remove, setBlocked, turnSignIn } from "../../../test/people.ts";
import type { Visitor } from "../../../test/people.ts";
import { DELETE as disconnectApp } from "../connected-apps/[id]/route.ts";
import { GET as listApps } from "../connected-apps/route.ts";

tempAccounts();
offerPeople();

async function disconnect(person: Visitor): Promise<void> {
  const answer = await listApps(read(person));
  const { apps } = connectedAppsReplySchema.parse(await answer.json());
  await Promise.all(
    apps.map(async ({ id }) =>
      disconnectApp(
        new Request("http://localhost/api/connected-apps", { method: "DELETE", headers: person }),
        withId(id),
      ),
    ),
  );
}

async function findInDatabase(secrets: string[]): Promise<string[]> {
  const { rows: tables } = await sql<{ name: string }>`
    SELECT table_name AS name FROM information_schema.tables WHERE table_schema = 'public'
  `.execute(currentDatabase());
  const contents = await Promise.all(
    tables.map(async ({ name }) => {
      const { rows } = await sql<{ row: string }>`SELECT entry::text AS row FROM ${sql.table(name)} AS entry`.execute(
        currentDatabase(),
      );
      return rows.map(({ row }) => row).join("\n");
    }),
  );
  return secrets.filter((secret) => contents.some((content) => content.includes(secret)));
}

describe("a connected app", () => {
  it("gets the same answer for somebody else's Fable as for one that doesn't exist", async () => {
    const owner = await newUser("owner@example.com");
    const theirs = await save(owner);
    const app = await connect(await newUser("nosy@example.com"));
    const rename = { revision: 1, input: { title: "Mine now" } };
    const askAbout = async (fable: string) =>
      Promise.all([
        callTool(app, "describe-home", { fable, input: {} }),
        callTool(app, "rename-home", { fable, ...rename }),
        callTool(app, "change-fable", { fable, revision: 1, actions: [{ name: "rename-home", input: rename.input }] }),
        callTool(app, "draw-plan", { fable, floor: 0 }),
        callTool(app, "duplicate-fable", { fable }),
        callTool(app, "read-plan-again", { fable, floor: 0 }),
        callTool(app, "delete-fable", { fable, revision: 1 }),
      ]);
    const answers = await askAbout(theirs);

    expect(answers).toStrictEqual(await askAbout(crypto.randomUUID()));
    expect(answers.map(({ isRefused }) => isRefused)).not.toContain(false);
    await expect(callTool(app, "list-fables")).resolves.toMatchObject({ said: { fables: [] } });
    await expect(titles(owner)).resolves.toStrictEqual(["Flat"]);
  });

  it("changes nothing when it may only look", async () => {
    const person = await newUser("careful@example.com");
    const fable = await save(person);
    const app = await connect(person, false);
    const rename = { fable, revision: 1, input: { title: "Changed" } };
    const answer = await send(bearer(app.token), "tools/call", { name: "rename-home", arguments: rename });

    await expect(answer.text()).resolves.toContain("rename-home not found");
    await expect(callTool(app, "describe-home", { fable, input: {} })).resolves.toMatchObject({ isRefused: false });
    await expect(toolsOf(app)).resolves.not.toContain("change-fable");
    await expect(revisionOf(fable)).resolves.toBe(1);
  });

  it.each<{ how: string; stop: (email: string, person: Visitor) => Promise<unknown> }>([
    { how: "Disconnect", stop: async (_email, person) => disconnect(person) },
    { how: "a block", stop: async (email) => setBlocked(await idOf(email), true) },
    { how: "deleting the account", stop: async (email) => remove(await idOf(email), email) },
    {
      how: "turning sign-in off in an emergency",
      stop: async () => {
        await turnSignIn("off");
        await turnSignIn("on");
      },
    },
  ])("is stopped at the next request by $how, for good", async ({ how, stop }) => {
    const email = `${how.replaceAll(" ", "-").toLowerCase()}@example.com`;
    const person = await newUser(email);
    const app = await connect(person);
    const before = await knock(app);
    await stop(email, person);

    expect([before, await knock(app), await refresh(app)]).toStrictEqual([200, 401, 400]);
  });

  it("uses only its own token, which opens nothing else and is kept nowhere", async () => {
    const person = await newUser("tokens@example.com");
    const app = await connect(person);
    const elsewhere = await listApps(read(bearer(app.token)));
    const withCookie = await send(person, "tools/list");

    expect([withCookie.status, elsewhere.status]).toStrictEqual([401, 401]);
    expect(withCookie.headers.get("www-authenticate")).toContain("/.well-known/oauth-protected-resource/api/mcp");
    await expect(findInDatabase([app.token, app.refreshToken, app.code])).resolves.toStrictEqual([]);
    await expect(findInDatabase([app.clientId])).resolves.toStrictEqual([app.clientId]);
  });

  it("can't call without end, and neither can another app of the same person", async () => {
    const person = await newUser("busy@example.com");
    const apps = [await connect(person), await connect(person)];
    await currentDatabase()
      .insertInto("app_calls")
      .values({ user_id: await idOf("busy@example.com"), since: new Date(), count: MOST_CALLS - 1 })
      .execute();
    const answers = await Promise.all([...apps, ...apps].map(async (app) => knock(app)));

    expect(answers.toSorted((one, other) => one - other)).toStrictEqual([200, 429, 429, 429]);
    await expect(knock(await connect(boss))).resolves.toBe(200);
  });
});

describe("registering an app", () => {
  it("is refused when the app wants the server to open an address, and after too many from one place", async () => {
    const place = { "x-forwarded-for": "10.9.9.9" };
    const greedy = await register({ jwks_uri: "https://example.com/keys" });
    const answers = await Promise.all(Array.from({ length: 21 }, async () => register({}, place)));
    const refused = answers.filter(({ status }) => status === 429);

    expect(greedy.status).toBe(400);
    expect(refused).toHaveLength(1);
  });
});
