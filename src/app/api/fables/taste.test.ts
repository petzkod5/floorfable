import { describe, expect, it } from "vitest";

import { NO_ANSWERS } from "../../../lib/design/taste.ts";
import { currentDatabase } from "../../../server/current-database.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { answer, tasteOf } from "../../../test/designs.ts";
import { remove, save } from "../../../test/fables.ts";
import { savedUses } from "../../../test/usage.ts";

tempAccounts();

const cosy = { ...NO_ANSWERS, colors: ["green"], budget: { amount: 3000, currency: "EUR" }, notes: "We read a lot." };

describe("answers", () => {
  it("keeps the answers of each Fable apart, copies them with it and deletes them with it", async () => {
    const person = await newUser("answers@example.com");
    const first = await save(person);
    const second = await save(person);

    await expect(tasteOf(person, first)).resolves.toStrictEqual({ answers: NO_ANSWERS, designedWith: null });

    await answer(person, first, { colors: ["red"] });
    await answer(person, first, cosy, cosy);
    const copy = await save(person, { copyOf: first });
    await answer(person, first, {}, cosy);
    const uses = await savedUses();

    expect(uses.at(-1)?.what).toMatchObject({ name: "fable-saved", from: "duplicate" });

    await expect(tasteOf(person, second)).resolves.toStrictEqual({ answers: NO_ANSWERS, designedWith: null });
    await expect(tasteOf(person, copy)).resolves.toStrictEqual({ answers: cosy, designedWith: cosy });

    await Promise.all([first, second, copy].map(async (id) => remove(person, id)));

    await expect(tasteOf(person, copy)).resolves.toBe(404);
    await expect(currentDatabase().selectFrom("taste_profiles").select("fable_id").execute()).resolves.toStrictEqual(
      [],
    );
  });

  it("shows, changes and copies nobody else's answers", async () => {
    const person = await newUser("private@example.com");
    const other = await newUser("curious@example.com");
    const id = await save(person);
    await answer(person, id, cosy);
    const copy = await save(other, { copyOf: id });

    await expect(tasteOf(other, id)).resolves.toBe(404);
    await expect(answer(other, id, {})).resolves.toBe(404);
    await expect(tasteOf({ cookie: "" }, id)).resolves.toBe(401);
    await expect(tasteOf(other, copy)).resolves.toMatchObject({ answers: NO_ANSWERS });
    await expect(tasteOf(person, id)).resolves.toMatchObject({ answers: cosy });
  });

  it("refuses answers it can't keep", async () => {
    const person = await newUser("careless@example.com");
    const id = await save(person);
    const refused = await Promise.all(
      [
        { notes: "a".repeat(501) },
        { avoid: "a\u0000b" },
        { budget: { amount: -1, currency: "USD" } },
        { colors: ["green", "green"] },
        { version: 2 },
      ].map(async (answers) => answer(person, id, answers)),
    );

    expect(refused).toStrictEqual([400, 400, 400, 400, 400]);
  });
});
