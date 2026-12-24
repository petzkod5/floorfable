import { describe, expect, it } from "vitest";

import { paintSurface } from "./paint-surface.ts";

describe("paintSurface", () => {
  it("paints the same picture every time", () => {
    expect(paintSurface("tile", 64)).toStrictEqual(paintSurface("tile", 64));
  });
});
