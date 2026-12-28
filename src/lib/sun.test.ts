import { describe, expect, it } from "vitest";

import { US_CITIES, WORLD_CITIES } from "./places.ts";
import { dayIn, localTime, sunAt, sunTimes } from "./sun.ts";
import type { Place, SunTimes } from "./sun.ts";

const cities = [...US_CITIES, ...WORLD_CITIES];

function city(start: string): Place {
  const found = cities.find(({ name }) => name.startsWith(start));
  if (!found) {
    throw new Error(`${start} isn't one of the listed cities.`);
  }
  return found;
}

function completeTimes(date: string, place: Place): { sunrise: number; sunset: number } {
  const { sunrise, sunset }: SunTimes = sunTimes(date, place);
  if (sunrise === null || sunset === null) {
    throw new Error(`The sun doesn't both rise and set in ${place.name} on ${date}.`);
  }
  return { sunrise, sunset };
}

const clock = (hours: number, minutes: number) => hours * 60 + minutes;

describe("sun position", () => {
  it("matches published sunrise and sunset", () => {
    const times = completeTimes("2026-12-21", city("New York"));

    expect(Math.abs(times.sunrise - clock(7, 17))).toBeLessThanOrEqual(2);
    expect(Math.abs(times.sunset - clock(16, 32))).toBeLessThanOrEqual(2);
  });

  it("copes with days that have no sunrise, or a sunset after midnight", () => {
    const north = { name: "Tromsø", latitude: 69.65, longitude: 18.96, zone: "Europe/Oslo" };

    expect(sunTimes("2026-06-21", north)).toStrictEqual({ sunrise: null, sunset: null });

    const late = completeTimes("2026-06-21", city("Reykjavik"));

    expect(late.sunset).toBeLessThan(late.sunrise);
  });
});

describe("clocks", () => {
  it("follows summer time", () => {
    expect(new Date(dayIn("America/New_York", "2026-01-15")(0)).toISOString()).toBe("2026-01-15T05:00:00.000Z");
    expect(new Date(dayIn("America/New_York", "2026-07-15")(0)).toISOString()).toBe("2026-07-15T04:00:00.000Z");
    expect(new Date(dayIn("Pacific/Auckland", "2026-07-15")(0)).toISOString()).toBe("2026-07-14T12:00:00.000Z");
    expect(localTime(Date.parse("2026-07-15T03:30:00Z"), "America/New_York")).toStrictEqual({
      date: "2026-07-14",
      minutes: clock(23, 30),
    });
  });
});

describe("a day when the clocks change", () => {
  it.each([
    ["New York", "2026-03-08", clock(1, 0), { altitude: -52.23, azimuth: 21.96 }],
    ["New York", "2026-03-08", clock(8, 0), { altitude: 6.87, azimuth: 102.37 }],
    ["Phoenix", "2026-03-08", clock(1, 0), { altitude: -60.98, azimuth: 10.81 }],
    ["Sydney", "2026-04-05", clock(9, 0), { altitude: 32.07, azimuth: 55.34 }],
  ])("has the sun where NASA's Horizons puts it: %s, %s, minute %i", (name, date, minutes, expected) => {
    const { altitude, azimuth } = sunAt({ place: city(name), date, minutes, facing: 0 });

    expect(Math.abs(altitude - expected.altitude)).toBeLessThan(0.05);
    expect(Math.abs(azimuth - expected.azimuth)).toBeLessThan(0.05);
  });
});
