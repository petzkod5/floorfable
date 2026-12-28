import { describe, expect, it } from "vitest";

import { addUp, keepWithin } from "./budget.ts";

describe("the budget", () => {
  it("adds up in whole cents, and passes over what costs too much for what is cheaper", () => {
    const [chair, sofa, lamp] = [{ price: 0.1 }, { price: 900 }, { price: 0.2 }];

    expect(addUp([chair, lamp])).toBe(0.3);
    expect(keepWithin([chair, sofa, lamp], 0.3)).toStrictEqual({ within: [chair, lamp], beyond: [sofa] });
    expect(keepWithin([chair, sofa, lamp], null).beyond).toStrictEqual([]);
  });
});
