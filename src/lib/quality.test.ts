import { describe, expect, it } from "vitest";

import { pickQuality } from "./quality.ts";

const laptop = { touch: false, cores: 8, memory: 8 };
const phone = { touch: true, cores: 8, memory: 8 };

describe("pickQuality", () => {
  it("guesses from the device on a first visit", () => {
    expect(pickQuality({ chosen: null, device: laptop, tooSlow: false })).toBe("high");
    expect(pickQuality({ chosen: null, device: phone, tooSlow: false })).toBe("low");
    expect(pickQuality({ chosen: null, device: { ...laptop, cores: 2 }, tooSlow: false })).toBe("low");
    expect(pickQuality({ chosen: null, device: { ...laptop, memory: 2 }, tooSlow: false })).toBe("low");
  });

  it("never overrules a choice made by hand", () => {
    expect(pickQuality({ chosen: "high", device: phone, tooSlow: true })).toBe("high");
    expect(pickQuality({ chosen: "low", device: laptop, tooSlow: false })).toBe("low");
  });
});
