import { describe, expect, it } from "vitest";

import type { HomeShape } from "./messages.ts";
import { hasSameContent } from "./same-content.ts";

function home(): HomeShape {
  return {
    kind: "home",
    corners: new Float32Array([0, 0, 0, 3, 0, 0, 3, 2.5, 0]),
    surfaceOf: new Uint16Array([0]),
    surfaces: [
      { facing: [0, 0, 1], spacing: 0.4, reach: Infinity, isSolid: true, blocksLight: true, isAlwaysLit: false },
    ],
    lamps: [{ at: [1, 2, 1], radius: 0.2, strength: 1 }],
  };
}

describe("hasSameContent", () => {
  it("takes a home for the same one only if nothing about it changed", () => {
    const { surfaces, lamps } = home();
    const changed = {
      corner: { ...home(), corners: new Float32Array([0, 0, 0, 3, 0, 0, 3, 2.501, 0]) },
      "one corner less": { ...home(), corners: new Float32Array([0, 0, 0, 3, 0, 0, 3, 2.5]) },
      surface: { ...home(), surfaces: surfaces.map((surface) => ({ ...surface, blocksLight: false })) },
      reach: { ...home(), surfaces: surfaces.map((surface) => ({ ...surface, reach: 4 })) },
      lamp: { ...home(), lamps: lamps.map((lamp) => ({ ...lamp, at: [1, 2, 1.01] })) },
      "no lamp": { ...home(), lamps: [] },
      "something new": { ...home(), roofs: [] },
    };

    expect(hasSameContent(home(), home())).toBe(true);
    expect(
      Object.entries(changed)
        .filter(([, other]) => hasSameContent(home(), other))
        .map(([name]) => name),
    ).toStrictEqual([]);
  });
});
