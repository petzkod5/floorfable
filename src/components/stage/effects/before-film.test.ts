import { Color, ShaderChunk } from "three";
import { describe, expect, it } from "vitest";

import { daylight } from "../../../lib/daylight.ts";
import { beforeFilm } from "./before-film.ts";

const [, neutral = ""] = ShaderChunk.tonemapping_pars_fragment.split("vec3 NeutralToneMapping");

function readNumber(before: string): number {
  const [, after = ""] = neutral.split(before);
  const [number = ""] = after.split(/[ ;]/u);
  return Number(number);
}

const START = readNumber("StartCompression = ") - readNumber("StartCompression = 0.8 - ");
const FADE = readNumber("Desaturation = ");

function showOnFilm(light: Color): Color {
  const peak = Math.max(light.r, light.g, light.b);
  if (peak < START) {
    return light;
  }
  const room = 1 - START;
  const newPeak = 1 - room ** 2 / (peak + room - START);
  const white = new Color(newPeak, newPeak, newPeak);
  return light.multiplyScalar(newPeak / peak).lerp(white, 1 - 1 / (FADE * (peak - newPeak) + 1));
}

describe("beforeFilm", () => {
  const skies = [-12, -6, 0, 6, 20, 50].map((altitude) => daylight(altitude).view);

  it("gives the colour that the film curve turns into the wanted one", () => {
    for (const wanted of ["#1e5a4e", "#cfe2e8", "#f4f8fa", ...skies]) {
      const [red, green, blue] = showOnFilm(beforeFilm(wanted)).toArray();
      const original = new Color(wanted);

      expect(red).toBeCloseTo(original.r, 3);
      expect(green).toBeCloseTo(original.g, 3);
      expect(blue).toBeCloseTo(original.b, 3);
    }
  });
});
