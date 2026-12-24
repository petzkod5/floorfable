import { guessPlace } from "../../../lib/places.ts";
import { defaultSun, sunTimes } from "../../../lib/sun.ts";
import type { SunSettings } from "../../../lib/sun.ts";

const BEFORE_SUNSET = 110;
const AFTERNOON = 900;

export function lateAfternoon(): SunSettings {
  const sun = defaultSun(guessPlace(new Intl.DateTimeFormat().resolvedOptions().timeZone));
  const { sunset } = sunTimes(sun.date, sun.place);
  return { ...sun, minutes: sunset === null ? AFTERNOON : sunset - BEFORE_SUNSET };
}
