import { itemAt } from "../../item-at.ts";
import { itemWithMost, sumOf } from "../tally.ts";
import type { Texture } from "./render.ts";
import { colourAt, countPixels, isCovered } from "./view.ts";
import type { Colour, View } from "./view.ts";

type Look = readonly [number, number, number, number];
type Shade = { look: Look; gain: Colour };
type Pair = { shown: Colour; wanted: Colour; look: Look };

const SHADES = 5;
const ROUNDS = 15;
const MIN_PIXELS = 60;
const SMALLEST_SHADE = 0.01;
const REACH = 0.12;
const WEIGHT_OF_LEAVING_IT = 0.05;
const GAMMA = 2.2;
const [MIN_GAIN, MAX_GAIN] = [0.3, 4];
const TEXTURE_CHANNELS = 3;
const REMEMBERED_STEPS = 32;

export function recolour(texture: Texture, shown: View, photo: View): Texture {
  const pairs = pairUp(shown, photo);
  const shades = findShades(pairs);
  if (shades.length === 0) {
    return texture;
  }
  const gains = new Map<string, Colour>();
  const pixels = Buffer.alloc(texture.pixels.length);
  for (let index = 0; index < texture.pixels.length / TEXTURE_CHANNELS; index++) {
    const colour = colourAt(texture, index, TEXTURE_CHANNELS);
    const key = colour.map((value) => Math.round(value * REMEMBERED_STEPS)).join(" ");
    const gain = gains.get(key) ?? gainFor(lookOf(colour), shades);
    gains.set(key, gain);
    for (const [part, value] of colour.entries()) {
      const corrected = Math.min(1, value ** GAMMA * (gain[part] ?? 1)) ** (1 / GAMMA);
      pixels.writeUInt8(Math.round(corrected * 255), index * TEXTURE_CHANNELS + part);
    }
  }
  return { side: texture.side, pixels };
}

function pairUp(shown: View, photo: View): Pair[] {
  return Array.from({ length: countPixels(photo) }, (_, index) => index)
    .filter((index) => isCovered(shown, index) && isCovered(photo, index))
    .map((index) => {
      const colour = colourAt(shown, index);
      return { shown: colour, wanted: colourAt(photo, index), look: lookOf(colour) };
    });
}

function lookOf([red, green, blue]: Colour): Look {
  const sum = red + green + blue + 0.05;
  return [(red / sum) * GAMMA, (green / sum) * GAMMA, (blue / sum) * GAMMA, (red + green + blue) * 0.3];
}

function findShades(pairs: readonly Pair[]): Shade[] {
  if (pairs.length < MIN_PIXELS) {
    return [];
  }
  let centres = spreadOut(pairs.map(({ look }) => look));
  for (let round = 0; round < ROUNDS; round++) {
    centres = groupByCentre(pairs, centres)
      .filter((group) => group.length > 0)
      .map((group) => middleOf(group));
  }
  const smallest = Math.max(MIN_PIXELS / 2, pairs.length * SMALLEST_SHADE);
  return groupByCentre(pairs, centres).flatMap((group, index) =>
    group.length < smallest ? [] : [{ look: itemAt(centres, index), gain: gainOf(group) }],
  );
}

function spreadOut(looks: readonly Look[]): Look[] {
  const chosen = [middle(looks)];
  while (chosen.length < SHADES) {
    const taken = [...chosen];
    chosen.push(itemWithMost(looks, (look) => Math.min(...taken.map((other) => distance(look, other)))));
  }
  return chosen;
}

function groupByCentre(pairs: readonly Pair[], centres: readonly Look[]): Pair[][] {
  const groups = centres.map((): Pair[] => []);
  for (const pair of pairs) {
    const distances = centres.map((centre) => distance(pair.look, centre));
    itemAt(groups, distances.indexOf(Math.min(...distances))).push(pair);
  }
  return groups;
}

function middleOf(group: readonly Pair[]): Look {
  return middle(group.map(({ look }) => look));
}

function middle(looks: readonly Look[]): Look {
  const average = (part: number): number => sumOf(looks, (look) => look[part] ?? 0) / looks.length;
  return [average(0), average(1), average(2), average(3)];
}

function gainOf(group: readonly Pair[]): Colour {
  const gain = (part: number): number => {
    const wanted = median(group.map((pair) => pair.wanted[part] ?? 0)) ** GAMMA;
    const shown = median(group.map((pair) => pair.shown[part] ?? 0)) ** GAMMA;
    return Math.min(MAX_GAIN, Math.max(MIN_GAIN, wanted / Math.max(shown, 0.002)));
  };
  return [gain(0), gain(1), gain(2)];
}

function gainFor(look: Look, shades: readonly Shade[]): Colour {
  const weights = shades.map((shade) => Math.exp(-((distance(look, shade.look) / REACH) ** 2)));
  const total = WEIGHT_OF_LEAVING_IT + sumOf(weights, (weight) => weight);
  const blend = (part: number): number =>
    Math.exp(
      sumOf(shades.entries(), ([index, { gain }]) => (itemAt(weights, index) / total) * Math.log(gain[part] ?? 1)),
    );
  return [blend(0), blend(1), blend(2)];
}

function distance(one: Look, other: Look): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2], one[3] - other[3]);
}

function median(values: readonly number[]): number {
  return itemAt(
    values.toSorted((one, other) => one - other),
    Math.floor(values.length / 2),
  );
}
