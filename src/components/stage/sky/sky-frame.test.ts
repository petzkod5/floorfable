import { Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { sunDirection } from "../../../lib/sun.ts";
import { skyFrame } from "./sky-frame.ts";

describe("skyFrame", () => {
  it("keeps the sun in the sky where the light in the rooms comes from, whichever way the plan faces", () => {
    const sun = { altitude: 30, azimuth: 120 };
    const inSky = (facing: number) => new Vector3(...sunDirection(sun, facing)).applyMatrix4(skyFrame(facing));
    const expected = new Vector3(...sunDirection(sun, 0));

    expect(inSky(90).distanceTo(expected)).toBeCloseTo(0);
    expect(inSky(215).distanceTo(expected)).toBeCloseTo(0);
  });
});
