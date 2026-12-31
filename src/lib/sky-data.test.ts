import { describe, expect, it } from "vitest";

import skyFile from "../../public/sky/sky.json";
import { readSkyData } from "./sky-data.ts";

describe("readSkyData", () => {
  it("turns down data of the right size when a sunlight number has changed", () => {
    const damaged = { ...skyFile, sunlight: skyFile.sunlight.replace("hzvz", "h3vz") };

    expect(() => readSkyData(damaged)).toThrow("damaged");
  });
});
