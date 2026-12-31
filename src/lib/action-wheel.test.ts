import { describe, expect, it } from "vitest";

import { optionToward, placeOnWheel } from "./action-wheel.ts";

describe("optionToward", () => {
  it("finds every option from where it's drawn", () => {
    for (const count of [1, 2, 3, 4, 7]) {
      const options = Array.from({ length: count }, (_, index) => index);

      expect(options.map((index) => optionToward(placeOnWheel(index, count), count))).toStrictEqual(options);
    }
  });

  it("chooses nothing until the mouse has moved far enough", () => {
    expect(optionToward({ x: 0, y: -20 }, 1)).toBeNull();
  });

  it("chooses nothing when a lone option is pushed away from", () => {
    expect(optionToward({ x: 0, y: 80 }, 1)).toBeNull();
  });
});
