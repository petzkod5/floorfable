import { describe, expect, it } from "vitest";

import { optionToward, placeOnWheel, pushFurther, WHEEL_RADIUS } from "./action-wheel.ts";

const CENTER = { x: 0, y: 0 };

describe("optionToward", () => {
  it("finds every option from where it's drawn", () => {
    for (const count of [1, 2, 3, 4, 7]) {
      const options = Array.from({ length: count }, (_, index) => index);

      expect(options.map((index) => optionToward(placeOnWheel(index, count), count))).toStrictEqual(options);
    }
  });

  it("chooses nothing until the mouse has moved far enough", () => {
    expect(optionToward(CENTER, 1)).toBeNull();
    expect(optionToward({ x: 0, y: -20 }, 1)).toBeNull();
  });

  it("chooses nothing when a lone option is pushed away from", () => {
    expect(optionToward({ x: 0, y: 80 }, 1)).toBeNull();
    expect(optionToward({ x: 90, y: 0 }, 1)).toBeNull();
  });
});

describe("pushFurther", () => {
  it("stays on the wheel, so turning back works at once", () => {
    const far = pushFurther(CENTER, { x: 0, y: 5000 });

    expect(far.y).toBeCloseTo(WHEEL_RADIUS);
    expect(pushFurther(far, { x: 0, y: -WHEEL_RADIUS - 50 }).y).toBeCloseTo(-50);
  });
});
