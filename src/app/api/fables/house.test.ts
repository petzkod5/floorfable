import { describe, expect, it } from "vitest";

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
});
