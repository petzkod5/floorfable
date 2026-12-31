import { describe, expect, it } from "vitest";

import { UNITS, parseLength } from "./units.ts";

describe("typing a length", () => {
  it("reads one with its own unit in the same way, whatever units are shown", () => {
    const typed = ["3.5 m", "350 cm", "11' 6\"", "11’ 6”", "138 in"];
    const read = UNITS.map((units) => typed.map((text) => parseLength(text, units)?.toFixed(3)));

    expect(read).toStrictEqual(UNITS.map(() => ["3.500", "3.500", "3.505", "3.505", "3.505"]));
    expect(UNITS.map((units) => parseLength("two", units))).toStrictEqual([null, null]);
  });
});
