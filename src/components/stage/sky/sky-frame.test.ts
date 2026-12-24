import { Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { US_CITIES, WORLD_CITIES } from "../../../lib/places.ts";
import { sunAt, sunDirection, sunTimes } from "../../../lib/sun.ts";
import type { Direction, Place } from "../../../lib/sun.ts";
import { skyFrame } from "./sky-frame.ts";

const EQUINOX = "2026-03-20";

const inSky = (direction: Direction, facing: number) => new Vector3(...direction).applyMatrix4(skyFrame(facing));

function city(start: string): Place {
  const found = [...US_CITIES, ...WORLD_CITIES].find(({ name }) => name.startsWith(start));
  if (!found) {
    throw new Error(`${start} isn't one of the listed cities.`);
  }
  return found;
}

function sunInSky(place: Place, moment: "sunrise" | "noon" | "sunset", facing: number): Vector3 {
  const { sunrise, sunset } = sunTimes(EQUINOX, place);
  if (sunrise === null || sunset === null) {
    throw new Error(`The sun doesn't both rise and set in ${place.name}.`);
  }
  const minutes = { sunrise, noon: (sunrise + sunset) / 2, sunset }[moment];
  return inSky(sunDirection(sunAt({ place, date: EQUINOX, minutes, facing }), facing), facing);
}

const missBy = (actual: Vector3, expected: Direction) => actual.distanceTo(new Vector3(...expected));

describe("skyFrame", () => {
  it("has the sun rise in the east, pass over the right side and set in the west, whichever way the plan faces", () => {
    for (const place of [city("New York"), city("Sydney")]) {
      const latitude = (place.latitude * Math.PI) / 180;
      for (const facing of [0, 90, 215]) {
        expect(missBy(sunInSky(place, "sunrise", facing), [1, 0, 0])).toBeCloseTo(0, 1);
        expect(missBy(sunInSky(place, "noon", facing), [0, Math.cos(latitude), Math.sin(latitude)])).toBeCloseTo(0, 1);
        expect(missBy(sunInSky(place, "sunset", facing), [-1, 0, 0])).toBeCloseTo(0, 1);
      }
    }
  });
});
