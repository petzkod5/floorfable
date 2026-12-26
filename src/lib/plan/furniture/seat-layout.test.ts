import { describe, expect, it } from "vitest";

import { seatLayoutFor } from "./seat-layout.ts";

const NOTHING = "nothing";

describe("the layout of a store's sofa", () => {
  it.each([
    ["Nomad Sofa with Chaise", 0.9, { left: NOTHING, right: NOTHING }],
    ["Cove Left-Facing Chaise Sectional", 1.6, { left: "chaise", right: NOTHING }],
    ["Mercer 6-Piece Corner Sectional with Chaise", 2.4, { left: "chaise", right: "return" }],
    ["Kova Box Modular 5-Piece U-Sectional", 2.1, { left: "return", right: "return" }],
    ["Three-Piece Form Sectional", 2.3, { left: NOTHING, right: "return" }],
  ])("follows the name and depth of the %s", (title, depth, fronts) => {
    expect(seatLayoutFor(title, { width: 3, depth, height: 0.8 }).fronts).toStrictEqual(fronts);
  });
});
