import { sql } from "kysely";
import { describe, expect, it } from "vitest";

import { currentDatabase } from "../../../../server/current-database.ts";
import { callAuth, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { arriveFrom, offerGitHub } from "../../../../test/fake-github.ts";
import { GET as visit } from "./route.ts";

const LONG = `/${"x".repeat(3000)}`;

tempAccounts();
offerGitHub();

async function longestSaved() {
  const { rows } = await sql`
    SELECT (SELECT count(*) FROM verifications) AS started, (SELECT count(*) FROM users) AS people,
      (SELECT max(length(name)) FROM users) AS name, (SELECT max(length(image)) FROM users) AS picture,
      (SELECT count(*) FROM rate_limits WHERE key LIKE '%made-up%') AS paths
  `.execute(currentDatabase());
  return rows[0];
}

describe("a request the app never sends", () => {
  it("is refused before anything of it is saved", async () => {
    const start = { provider: "github", callbackURL: "/", errorCallbackURL: "/login" };
    const person = { email: "new@example.com", password: "correct horse battery", name: "New", callbackURL: "/login" };
    const requests: [string, object][] = [
      ["/sign-in/social", { ...start, additionalData: { note: "x" } }],
      ["/sign-in/social", { ...start, callbackURL: LONG }],
      ["/sign-in/social", { ...start, errorCallbackURL: LONG }],
      ["/sign-up/email", { ...person, name: LONG }],
      ["/sign-up/email", { ...person, name: "half a \uD800 pair" }],
      ["/sign-up/email", { ...person, name: "nothing \0 here" }],
      ["/sign-up/email", { ...person, callbackURL: "http://localhost/half-a-\uD800-pair" }],
      ["/sign-up/email", { ...person, image: "/me.png" }],
      ["/sign-up/email", { ...person, email: `${"x".repeat(300)}@example.com` }],
    ];
    const answers = await Promise.all(requests.map(async ([route, body]) => callAuth(route, body)));
    const places = [
      "made-up",
      "callback/made-up",
      "reset-password/%00?callbackURL=/reset-password",
      "reset-password/made-up?callbackURL=/reset-password",
    ];
    const visits = await Promise.all(
      places.map(async (place) => visit(new Request(`http://localhost/api/auth/${place}`))),
    );
    const saved = await longestSaved();

    expect(answers.map(({ status }) => status)).toStrictEqual(requests.map(() => 400));
    expect(visits.map(({ status }) => status)).toStrictEqual([404, 404, 404, 302]);
    expect(saved).toMatchObject({ started: 0, people: 0, paths: 0 });
  });

  it("confirms nobody, even with the right link", async () => {
    const email = "careful@example.com";
    await signUp({ email });
    const people = currentDatabase().selectFrom("users").select(["id", "emailVerified"]).where("email", "=", email);
    const { id } = await people.executeTakeFirstOrThrow();
    await currentDatabase()
      .insertInto("verifications")
      .values({ id: "link", identifier: "reset-password:right", value: id, expiresAt: new Date("2999-01-01") })
      .execute();
    const body = { token: "right", newPassword: "a brand new one" };
    const refused = await callAuth("/reset-password?token=a&token=b", body);
    const person = await people.executeTakeFirst();
    const accepted = await callAuth("/reset-password", body);

    expect([refused.status, person?.emailVerified, accepted.status]).toStrictEqual([400, false, 200]);
  });
});

describe("a long profile from another service", () => {
  it("is saved with a shorter name and no picture", async () => {
    const profile = { id: "1", login: "tester", name: LONG, avatar_url: LONG, email: null };
    const emails = [{ email: "tester@example.com", primary: true, verified: true }];
    const { user } = await arriveFrom("github", [{ access_token: "token", token_type: "bearer" }, profile, emails], "");

    expect(user?.email).toBe("tester@example.com");
    await expect(longestSaved()).resolves.toMatchObject({ name: 254, picture: null });
  });
});
