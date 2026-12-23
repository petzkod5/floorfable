import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { ROOM_LIGHT_URL } from "../../src/lib/materials.ts";

describe("public/materials", () => {
  it("has the picture of a room", () => {
    expect(existsSync(`public${ROOM_LIGHT_URL}`)).toBe(true);
  });
});
