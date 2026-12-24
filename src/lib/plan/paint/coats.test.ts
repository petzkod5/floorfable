import { describe, expect, it } from "vitest";

import { addCoat, coatsSchema, colorAt, visibleCoats } from "./coats.ts";

const RED = "#aa0000";
const BLUE = "#0000aa";
const wall = { x: 1, z: 2, part: "wall" } as const;
const behind = { x: 1, z: 2.08, part: "wall" } as const;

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

  it("keeps floors apart, and takes paint saved without one as the main floor's", () => {
    const upstairs = addCoat([], { ...wall, storey: 1, color: RED });
    const older = coatsSchema.parse([{ x: 1, z: 2, color: BLUE }]);

    expect(colorAt(upstairs, { ...wall, storey: 1 })).toBe(RED);
    expect(colorAt(upstairs, { ...wall, storey: 0 })).toBeNull();
    expect(colorAt(older, { ...wall, storey: 0 })).toBe(BLUE);
  });

  it("keeps a wall, a frame and a ceiling in the same place apart", () => {
    const coats = addCoat([], { ...wall, part: "ceiling", color: RED });

    expect(colorAt(coats, { ...wall, part: "ceiling" })).toBe(RED);
    expect(colorAt(coats, wall)).toBeNull();
    expect(colorAt(coats, { ...wall, part: "frame" })).toBeNull();
  });

  it("reads paint saved before ceilings could be painted as paint on walls", () => {
    expect(coatsSchema.parse([{ x: 1, z: 2, color: RED }])).toStrictEqual([{ ...wall, color: RED }]);
  });

  it("refuses anything but a plain color", () => {
    expect(coatsSchema.safeParse([{ ...wall, color: "url(x)" }]).success).toBe(false);
    expect(coatsSchema.safeParse([{ ...wall, color: BLUE }]).success).toBe(true);
  });
});
