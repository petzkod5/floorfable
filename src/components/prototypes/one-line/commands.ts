import { PAINT_COLORS } from "../../../lib/paint-colors.ts";
import { sunTimes } from "../../../lib/sun.ts";
import { formatClock } from "../../sun/day-format.ts";
import type { GlyphName } from "../shared/Glyph.tsx";
import { coatAll, wallsIn } from "../shared/use-paints.ts";
import type { Prototype } from "../shared/use-prototype.ts";
import type { Look } from "./look.ts";
import { readTimes } from "./read-times.ts";

export type Command = {
  label: string;
  aside: string;
  glyph: GlyphName;
  swatch?: string;
  words?: string;
  look?: Look;
  act?: () => void;
};

const MOST_SHOWN = 24;
const SUGGESTED = [
  "Walk in",
  "Paint Living room sage",
  "Sunset",
  "Go to Kitchen",
  "Look straight down",
  "Hide furniture",
];
const AROUND_SUNSET = 40;

export function commandsFor(prototype: Prototype): Command[] {
  return [
    ...viewCommands(prototype),
    ...roomCommands(prototype),
    ...lightCommands(prototype),
    ...paintCommands(prototype),
    ...homeCommands(prototype),
  ];
}

export function findCommands(prototype: Prototype, all: Command[], query: string): Command[] {
  const wanted = query.toLowerCase().split(/\s+/u).filter(Boolean);
  if (wanted.length === 0) {
    return suggestions(all);
  }
  const times = readTimes(query).map((minutes) => timeCommand(prototype, minutes));
  const matches = all.filter(({ label, words = "" }) => {
    const known = `${label} ${words}`.toLowerCase().split(/\s+/u);
    return wanted.every((word) => known.some((candidate) => candidate.startsWith(word)));
  });
  return [...times, ...matches].slice(0, MOST_SHOWN);
}

function suggestions(all: Command[]): Command[] {
  return SUGGESTED.flatMap((label) => all.filter((command) => command.label === label));
}

function viewCommands({ isWalking, walkIn, leave, booth }: Prototype): Command[] {
  return [
    ...(isWalking
      ? []
      : [{ label: "Walk in", aside: "View", glyph: "walk", words: "through inside enter", act: walkIn } as const]),
    { label: "Look from above", aside: "View", glyph: "model", words: "3d model", look: { isPlan: false }, act: leave },
    {
      label: "Look straight down",
      aside: "View",
      glyph: "plan",
      words: "plan top",
      look: { isPlan: true },
      act: leave,
    },
    { label: "Take a photo", aside: "Photo", glyph: "camera", words: "picture", act: () => booth.current?.takePhoto() },
    { label: "Saved photos", aside: "Photo", glyph: "camera", words: "album", act: () => booth.current?.openAlbum() },
  ];
}

function roomCommands({ plan, walkInto }: Prototype): Command[] {
  return plan.rooms.map((room) => ({
    label: `Go to ${room.name}`,
    aside: "Room",
    glyph: "walk",
    words: "stand walk",
    act: () => walkInto(room),
  }));
}

function lightCommands(prototype: Prototype): Command[] {
  const { sun } = prototype;
  const { sunrise, sunset } = sunTimes(sun.date, sun.place);
  const moments = [
    { label: "Morning", minutes: sunrise === null ? 480 : sunrise + AROUND_SUNSET },
    { label: "Noon", minutes: 720 },
    { label: "Sunset", minutes: sunset === null ? 1080 : sunset - AROUND_SUNSET },
    { label: "Night", minutes: 1320 },
  ];
  return [
    ...moments.map(({ label, minutes }) => ({
      ...timeCommand(prototype, minutes),
      label,
      aside: formatClock(minutes),
    })),
    { label: "Even light", aside: "Light", glyph: "sun", words: "no sun off", look: { isSunny: false } },
  ];
}

function timeCommand({ sun }: Prototype, minutes: number): Command {
  return {
    label: `Set the time to ${formatClock(minutes)}`,
    aside: "Light",
    glyph: "sun",
    words: "light sun time",
    look: { isSunny: true, sun: { ...sun, minutes } },
  };
}

function paintCommands({ plan, surfaces, coats, undo }: Prototype): Command[] {
  const homes = [
    ...plan.rooms.map((room) => ({ name: room.name, walls: wallsIn(surfaces, room) })),
    { name: "every room", walls: surfaces },
  ];
  const paints = homes.flatMap(({ name, walls }) =>
    PAINT_COLORS.map(({ name: paint, color }) => ({
      label: `Paint ${name} ${paint.toLowerCase()}`,
      aside: "Paint",
      glyph: "roller" as const,
      swatch: color,
      words: "color wall",
      look: { coats: coatAll(coats, walls, color) },
    })),
  );
  const clear: Command = {
    label: "Remove all paint",
    aside: "Paint",
    glyph: "roller",
    words: "bare",
    look: { coats: [] },
  };
  const back: Command = { label: "Undo the last coat", aside: "Paint", glyph: "undo", act: undo };
  return coats.length > 0 ? [...paints, back, clear] : paints;
}

function homeCommands({ isFurnished, units, setUnits }: Prototype): Command[] {
  const others = units === "ft" ? "meters" : "feet";
  return [
    {
      label: isFurnished ? "Hide furniture" : "Show furniture",
      aside: "Home",
      glyph: "sofa",
      look: { isFurnished: !isFurnished },
    },
    {
      label: `Measure in ${others}`,
      aside: "Home",
      glyph: "ruler",
      words: "units",
      act: () => setUnits(units === "ft" ? "m" : "ft"),
    },
  ];
}
