import { describe, expect, it } from "vitest";

import { createStarterHome } from "../../../lib/home/starter-home.ts";
import { openFable, toStoredHome } from "../../../lib/home/stored-home.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { open, save } from "../../../test/fables.ts";
import { house, mainFloor, put } from "../../../test/houses.ts";

tempAccounts();

describe("a Fable of a whole house", () => {
  it("keeps every floor, its picture and the roof, for its owner only", async () => {
    const [owner, other] = [await newUser("builder@example.com"), await newUser("neighbour@example.com")];
    const id = await save(owner);
    const taken = await put(other, id);
    const saved = await put(owner, id);

    expect([taken.status, saved.status]).toStrictEqual([404, 200]);
    await expect(open(owner, id)).resolves.toMatchObject({
      title: "House",
      plan: mainFloor.raw,
      picture: mainFloor.picture,
      house,
    });
  });

  it("keeps a home that was drawn here, with the scale and place of its floor", async () => {
    const owner = await newUser("drawer@example.com");
    const home = createStarterHome();
    const { plan, picture } = toStoredHome(home);
    const id = await save(owner, toStoredHome(home));
    const opened = await open(owner, id);

    expect(opened).toMatchObject({ title: home.title, plan, picture });
    expect(openFable(opened).home.house.ground.placed).toStrictEqual(home.house.ground.placed);
  });
});
