import { describe, expect, it } from "vitest";

import { nearestName } from "./names-apart.ts";

const FINGER = 8;
const boxes = [
  { x: 50, y: 10, width: 80, height: 18 },
  { x: 130, y: 10, width: 60, height: 18 },
];

describe("the name that a tap opens", () => {
  it("is the one under the finger, then the nearest within reach", () => {
    const [insideFirst, betweenButNearerFirst, betweenButNearerSecond, outOfReach] = [89, 93, 97, 169];
    const spots = [insideFirst, betweenButNearerFirst, betweenButNearerSecond, outOfReach];

    expect(spots.map((x) => nearestName(boxes, { x, y: 10 }, FINGER))).toStrictEqual([0, 0, 1, null]);
    expect(nearestName(boxes, { x: 93, y: 10 }, 0)).toBeNull();
  });
});
