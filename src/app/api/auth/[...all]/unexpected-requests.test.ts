import { describe, expect, it } from "vitest";
import { z } from "zod";

import { db } from "../../../../server/db.ts";
import { callAuth, tempAccounts } from "../../../../test/accounts.ts";
import { arriveFrom, offerGitHub } from "../../../../test/fake-github.ts";
import { GET as visit } from "./route.ts";

const LONG = `/${"x".repeat(3000)}`;
const savedSchema = z.object({
  started: z.number(),
  people: z.number(),
  name: z.number().nullable(),
  picture: z.number().nullable(),
  path: z.number(),
});

tempAccounts();
offerGitHub();

async function longestSaved() {
  const database = await db();
  const row = database
    .prepare(
      `SELECT (SELECT COUNT(*) FROM verifications) AS started, (SELECT COUNT(*) FROM users) AS people,
         (SELECT MAX(LENGTH(name)) FROM users) AS name, (SELECT MAX(LENGTH(image)) FROM users) AS picture,
         (SELECT MAX(LENGTH(key)) FROM rate_limits) AS path`,
    )
    .get();
  return savedSchema.parse(row);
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
      ["/sign-up/email", { ...person, image: "/me.png" }],
      ["/sign-up/email", { ...person, email: `${"x".repeat(300)}@example.com` }],
    ];
    const answers = await Promise.all(requests.map(async ([route, body]) => callAuth(route, body)));
    const tooLong = await visit(new Request(`http://localhost/api/auth${LONG}`));
    const saved = await longestSaved();

    expect(answers.map(({ status }) => status)).toStrictEqual(requests.map(() => 400));
    expect(tooLong.status).toBe(404);
    expect(saved).toMatchObject({ started: 0, people: 0 });
    expect(saved.path).toBeLessThan(100);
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
