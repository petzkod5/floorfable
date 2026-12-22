import { describe, expect, it } from "vitest";

import skyFile from "../../public/sky/sky.json";
import { readSkyData, SKY_CHANNELS, SKY_COLUMNS, SKY_ROWS } from "./sky-data.ts";

describe("readSkyData", () => {
  it("unpacks the committed file", () => {
    const { scattering, sunlight } = readSkyData(skyFile);

    expect(scattering).toHaveLength(SKY_COLUMNS * SKY_ROWS * SKY_CHANNELS);
    expect(sunlight).toHaveLength(SKY_COLUMNS * SKY_CHANNELS);
  });

  it("turns down data that's cut short", () => {
    expect(() => readSkyData({ scattering: "AAAA", sunlight: "AAAA" })).toThrow("incomplete");
  });
});
