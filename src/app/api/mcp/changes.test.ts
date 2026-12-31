import { describe, expect, it } from "vitest";

import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { connect, callTool } from "../../../test/apps.ts";
import { change, open, revisionOf, save } from "../../../test/fables.ts";

tempAccounts();

const rename = (title: string) => ({ name: "rename-home", input: { title } });

describe("a change through an app", () => {
  it("is saved as the studio would save it, all of it or none", async () => {
    const person = await newUser("furnisher@example.com");
    const fable = await save(person);
    const app = await connect(person);
    const outside = { floor: 0, item: { kind: "simple", type: "armchair" }, at: { x: 90, z: 90 } };
    const badActions = [rename("Half done"), { name: "add-furniture", input: outside }];
    const refused = await callTool(app, "change-fable", { fable, revision: 1, actions: badActions });
    const untouched = await open(person, fable);
    const saved = await callTool(app, "change-fable", { fable, revision: 1, actions: [rename("Beach house")] });

    expect(refused).toMatchObject({ isRefused: true, said: { action: 2, saved: "nothing" } });
    expect(untouched).toMatchObject({ title: "Flat", revision: 1 });
    expect(saved).toMatchObject({ isRefused: false, said: { revision: 2 } });
    await expect(open(person, fable)).resolves.toMatchObject({ title: "Beach house", revision: 2 });
  });

  it("is refused when the Fable changed in the meantime, and so is deleting it", async () => {
    const person = await newUser("two-tabs@example.com");
    const fable = await save(person);
    const app = await connect(person);
    await change(person, fable, { title: "From the studio" });
    const old = { fable, revision: 1 };
    const answers = [
      await callTool(app, "rename-home", { ...old, input: { title: "From the app" } }),
      await callTool(app, "delete-fable", old),
    ];

    expect(answers).toMatchObject([
      { isRefused: true, said: { revision: 2 } },
      { isRefused: true, said: { revision: 2 } },
    ]);
    await expect(open(person, fable)).resolves.toMatchObject({ title: "From the studio" });
  });

  it("is saved for only one of two apps that change the same Fable at once", async () => {
    const person = await newUser("at-once@example.com");
    const fable = await save(person);
    const apps = [await connect(person), await connect(person)];
    const answers = await Promise.all(
      apps.map(async (app, index) =>
        callTool(app, "rename-home", { fable, revision: 1, input: { title: `App ${index}` } }),
      ),
    );

    expect(answers.filter(({ isRefused }) => !isRefused)).toHaveLength(1);
    await expect(revisionOf(fable)).resolves.toBe(2);
  });
});
