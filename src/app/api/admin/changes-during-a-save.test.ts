import { sql } from "kysely";
import { describe, expect, it } from "vitest";

import { currentDatabase } from "../../../server/current-database.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { change, save } from "../../../test/fables.ts";
import { overlap } from "../../../test/overlap.ts";
import { boss, idOf, offerPeople, remove, setBlocked } from "../../../test/people.ts";
import { PUT as changeSignIn } from "./sign-in/route.ts";

tempAccounts();
offerPeople();

async function turnSignInOff() {
  const body = JSON.stringify({ isSignInOn: false });
  return changeSignIn(new Request("http://localhost/api/admin/sign-in", { method: "PUT", headers: boss, body }));
}

async function titleOf(id: string) {
  const fable = await currentDatabase().selectFrom("fables").select("title").where("id", "=", id).executeTakeFirst();
  return fable?.title;
}

describe("saving a Fable at the moment its owner is shut out", () => {
  it.each([
    ["a block", async (email: string) => setBlocked(await idOf(email), true), ["Saved", "Flat"]],
    ["a deletion", async (email: string) => remove(await idOf(email), email), [undefined, undefined]],
    ["the emergency switch", turnSignInOff, ["Saved", "Flat"]],
  ])("works before %s, and is refused after it", async (name, shutOut, titles) => {
    const [email, otherEmail] = [`${name.replaceAll(" ", "-")}@example.com`, `after-${name.length}@example.com`];
    const [person, other] = [await newUser(email), await newUser(otherEmail)];
    const [early, late] = [await save(person), await save(other)];
    const itsRow = sql`SELECT FROM fables WHERE id = ${early} FOR UPDATE`;
    const itsSession = sql`SELECT FROM sessions WHERE "userId" = ${await idOf(otherEmail)} FOR UPDATE`;
    const [saved] = await overlap(
      itsRow,
      async () => change(person, early, { title: "Saved" }),
      async () => shutOut(email),
    );
    await sql`UPDATE settings SET value = 'on' WHERE name = 'sign_in'`.execute(currentDatabase());
    const again = await newUser(otherEmail);
    const [, refused] = await overlap(
      itsSession,
      async () => shutOut(otherEmail),
      async () => change(again, late, { title: "Too late" }),
    );

    expect([saved.status, refused.status]).toStrictEqual([200, 401]);
    expect([await titleOf(early), await titleOf(late)]).toStrictEqual(titles);
  });
});
