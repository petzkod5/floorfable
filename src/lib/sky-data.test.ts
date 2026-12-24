import { describe, expect, it } from "vitest";

import skyFile from "../../public/sky/sky.json";
import { readSkyData } from "./sky-data.ts";

describe("readSkyData", () => {
  it.each([
    ["a sunlight number has changed", { ...skyFile, sunlight: skyFile.sunlight.replace("hzvz", "h3vz") }],
    ["the scattering is all zeros", { ...skyFile, scattering: zerosLike(skyFile.scattering) }],
  ])("turns down data of the right size when %s", (_reason, damaged) => {
    expect(() => readSkyData(damaged)).toThrow("damaged");
  });
});

function zerosLike(packed: string): string {
  return Buffer.alloc(Buffer.from(packed, "base64").length).toString("base64");
}
