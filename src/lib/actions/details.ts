import { z } from "zod";

import { fableSettingsSchema, fableTitleSchema, sunSettingsSchema } from "../fable.ts";
import type { View } from "../home/home.ts";
import { inPlace } from "../sun.ts";
import { defineViewChange, refuse } from "./action.ts";

const { place, date, minutes, facing } = sunSettingsSchema.shape;

const sunlightInput = z
  .strictObject({
    on: z.boolean().optional().describe("Whether the home is lit by the real sun, or evenly."),
    place: place
      .optional()
      .describe("The city the home is in, with its time zone, such as America/New_York. The sun needs one."),
    date: date.optional().describe("The day, such as 2026-06-21."),
    minutes: minutes.optional().describe("The time there, in minutes after midnight."),
    facing: facing
      .optional()
      .describe("The compass direction at the top of the plan, in degrees: 0 is north and 90 east."),
  })
  .refine((wanted) => Object.values(wanted).some((value) => value !== undefined), "Say what to change.");

type Sunlight = View["sun"];

export const DETAIL_ACTIONS = {
  "rename-home": defineViewChange(
    { description: "Gives the home another name.", input: z.strictObject({ title: fableTitleSchema }) },
    (opened, { title }) => ({
      refusal: null,
      opened: title === opened.home.title ? opened : { ...opened, home: { ...opened.home, title } },
      change: { words: `renamed the home to ${title}`, storey: null, ids: [] },
    }),
  ),
  "change-units": defineViewChange(
    {
      description: "Shows sizes in feet or in metres. All actions keep using metres.",
      input: z.strictObject({ units: fableSettingsSchema.shape.units }),
    },
    (opened, { units }) => ({
      refusal: null,
      opened: units === opened.view.units ? opened : { ...opened, view: { ...opened.view, units } },
      change: { words: `changed the units to ${units === "m" ? "metres" : "feet"}`, storey: null, ids: [] },
    }),
  ),
  "change-sunlight": defineViewChange(
    {
      description:
        "Switches the real sun on or off, and sets the city, the day, the time and which way the plan faces. The rest stays.",
      input: sunlightInput,
    },
    (opened, wanted) => {
      const before = opened.view.sun;
      const sun = withSunlight(before, wanted);
      if (!sun) {
        return refuse("The sun needs a city first. Give a place, too.");
      }
      const isSame = JSON.stringify(sun) === JSON.stringify(before);
      return {
        refusal: null,
        opened: isSame ? opened : { ...opened, view: { ...opened.view, sun } },
        change: { words: "changed the sunlight", storey: null, ids: [] },
      };
    },
  ),
};

function withSunlight({ on, settings }: Sunlight, wanted: z.infer<typeof sunlightInput>): Sunlight | null {
  const start = wanted.place ? inPlace(settings, wanted.place) : settings;
  if (!start) {
    const isOnlyOff = Object.entries(wanted).every(([name, value]) => name === "on" && value === false);
    return isOnlyOff ? { on: false, settings } : null;
  }
  return {
    on: wanted.on ?? on,
    settings: {
      ...start,
      date: wanted.date ?? start.date,
      minutes: wanted.minutes ?? start.minutes,
      facing: wanted.facing ?? start.facing,
    },
  };
}
