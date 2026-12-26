import { describe, expect, it } from "vitest";

import { itemAt } from "../../lib/item-at.ts";
import { WORLD_CITIES } from "../../lib/places.ts";
import { defaultSun } from "../../lib/sun.ts";
import type { SunSettings } from "../../lib/sun.ts";
import { changeSun, restoreSun } from "./sun-state.ts";

const sun = defaultSun(itemAt(WORLD_CITIES, 0));
const noon = { isOn: true, sun: { ...sun, minutes: 720 }, asksForCity: false, timesRestored: 0 };
const beforeMidnight = { on: true, settings: { ...sun, minutes: 1435 } };
const moveToEvening = (settings: SunSettings) => ({ ...settings, minutes: 1260 });

describe("the sun's settings", () => {
  it("keep a Fable's saved time when the day was still playing", () => {
    const opened = restoreSun(noon, beforeMidnight);

    expect(changeSun(opened, { timesRestored: noon.timesRestored, apply: moveToEvening })).toBe(opened);
    expect(opened.sun?.minutes).toBe(1435);
    expect(changeSun(opened, { timesRestored: opened.timesRestored, apply: moveToEvening }).sun?.minutes).toBe(1260);
  });
});
