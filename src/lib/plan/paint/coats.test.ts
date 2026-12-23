import { describe, expect, it } from "vitest";

import { addCoat, coatsSchema, colorAt, visibleCoats } from "./coats.ts";

const RED = "#aa0000";
const BLUE = "#0000aa";
const wall = { x: 1, z: 2 };
const behind = { x: 1, z: 2.08 };

describe("coats of paint", () => {
  it("shows the last coat, and only on its own side of the thinnest wall", () => {
    const coats = addCoat(addCoat([], { ...wall, color: RED }), { ...wall, color: BLUE });

    expect(colorAt(coats, wall)).toBe(BLUE);
    expect(colorAt(coats.slice(0, -1), wall)).toBe(RED);
    expect(colorAt(coats, behind)).toBeNull();
  });

  it("adds nothing when the wall already has that color", () => {
    const coats = addCoat([], { ...wall, color: RED });

    expect(addCoat(coats, { ...wall, color: RED })).toBe(coats);
    expect(addCoat([], { ...wall, color: null })).toStrictEqual([]);
  });

  it("saves only what can be seen", () => {
    const coats = [
      { ...wall, color: RED },
      { ...behind, color: RED },
      { ...wall, color: BLUE },
      { ...behind, color: null },
    ];

    expect(visibleCoats(coats)).toStrictEqual([{ ...wall, color: BLUE }]);
  });

  it("refuses anything but a plain color", () => {
    expect(coatsSchema.safeParse([{ ...wall, color: "url(x)" }]).success).toBe(false);
    expect(coatsSchema.safeParse([{ ...wall, color: BLUE }]).success).toBe(true);
  });
});
