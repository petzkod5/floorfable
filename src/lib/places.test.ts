import { describe, expect, it } from "vitest";

import { guessPlace } from "./places.ts";

const now = Date.parse("2026-12-26T12:00:00Z");

describe("the city guessed from a computer's time zone", () => {
  it.each([
    ["known by its old name", "America/Buenos_Aires", "Buenos Aires, Argentina"],
    ["with the same clock on the same continent", "Asia/Calcutta", "Delhi, India"],
    ["on the same side of the equator", "America/Rio_Branco", "Lima, Peru"],
    ["missing when only a city across the equator fits", "Africa/Tripoli", undefined],
    ["missing when no clock nearby fits", "Asia/Karachi", undefined],
  ])("is %s", (_, zone, name) => {
    expect(guessPlace(zone, now)?.name).toBe(name);
  });
});
