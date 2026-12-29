import { expect, it } from "vitest";

import { parseDimensions } from "./parse.ts";
import { readHeight, readQuantity } from "./quantity.ts";
import type { Shape } from "./shape.ts";

type Sides = [number | null, number | null, number | null];

function size(text: string, unit?: "in" | "cm", shape?: Shape): Sides | null {
  const found = parseDimensions(text, unit, shape);
  return found && [found.widthCm, found.depthCm, found.heightCm];
}

it("reads width, depth and height written with letters after the numbers", () => {
  expect(size('Overall: 84"W x 36"D x 32"H')).toEqual([213.4, 91.4, 81.3]);
  expect(size("84 in W x 36 in D x 32 in H")).toEqual([213.4, 91.4, 81.3]);
  expect(size('84" wide x 36" deep x 32" high')).toEqual([213.4, 91.4, 81.3]);
});

it("reads a unit written once at the end", () => {
  expect(size("Dimensions: 213 x 91 x 81 cm")).toEqual([213, 91, 81]);
  expect(size("84 x 36 x 32 inches")).toEqual([213.4, 91.4, 81.3]);
  expect(size("2130 x 910 x 810 mm")).toEqual([213, 91, 81]);
  expect(size("2,130 x 910 x 810 mm")).toEqual([213, 91, 81]);
});

it("reads a size that is given in inches and centimetres once, and never takes the centimetres for inches", () => {
  const expected = [213.4, 91.4, 81.3];
  for (const text of [
    "84W x 36D x 32H in 213.36W x 91.44D x 81.28H cm",
    "213.36W x 91.44D x 81.28H cm (84W x 36D x 32H in)",
    '84"W × 36"D × 32"H [213.36W × 91.44D × 81.28H cm]',
    "2133.6W x 914.4D x 812.8H mm",
    "213.36W x 91.44D x 81.28H in cm",
    "Dimensions (cm): 213.36W x 91.44D x 81.28H in walnut",
    "in: 84W x 36D x 32H cm: 213.36W x 91.44D x 81.28H",
    "Width: 213.36, Depth: 91.44, Height: 81.28 cm",
  ]) {
    expect(size(text), text).toEqual(expected);
  }
  expect(size('36"D x 72"H (91.44 cm x 182.88 cm)')).toEqual([null, 91.4, 182.9]);
  expect(size("Carton dimensions: 84.25W x 36.25D x 32.25H in 214W x 92.08D x 81.92H cm")).toBeNull();
});

it("treats a length as the width, and the width beside it as the depth", () => {
  expect(size('84"L x 36"W x 32"H')).toEqual([213.4, 91.4, 81.3]);
  expect(size("Length: 80 in, Width: 60 in, Height: 40 in")).toEqual([203.2, 152.4, 101.6]);
});

it("reads labelled lines", () => {
  expect(size('Overall Width: 84"\nOverall Depth: 36"\nOverall Height: 32"')).toEqual([213.4, 91.4, 81.3]);
  expect(size("Width 84 cm Depth 36 cm Height 32 cm")).toEqual([84, 36, 32]);
});

it("makes round things as wide as they are deep", () => {
  expect(size('Diameter: 36" Height: 18"')).toEqual([91.4, 91.4, 45.7]);
  expect(size('36"Dia x 18"H')).toEqual([91.4, 91.4, 45.7]);
});

it("takes the depth of a table for its diameter only when it's round and no width is given", () => {
  const table: Shape = { table: "any" };
  const sunpan = "35.50D x 16.25H in 90.17D x 41.28H cm";
  expect(size(`Round coffee table\n${sunpan}`, "in", table)).toEqual([90.2, 90.2, 41.3]);
  expect(size(sunpan, "in", { table: "round" })).toEqual([90.2, 90.2, 41.3]);
  for (const text of ["Coffee table with round legs", "Half-round side table", "Round table, up to 60 in wide."]) {
    expect(size(`${text}\n${sunpan}`, "in", table), text).toEqual([null, 90.2, 41.3]);
  }
  expect(size(`Goes with a round table\n${sunpan}`)).toEqual([null, 90.2, 41.3]);
});

it("reads a store's real description: a choice of lengths, sizes of parts, and a back height for how tall it stands", () => {
  const text =
    'Back Height: 30" Seat Height: 19" Seat Depth: 26" Depth: 41" Length: Select from 64", 78" or 88" DIMENSIONS PDF';
  expect(size(text)).toEqual([null, 104.1, 76.2]);
});

it("leaves out the size of a part", () => {
  expect(size('Seat Depth: 26" Seat Height: 19" Arm Height: 26"')).toBeNull();
  expect(size('Seat: 21" x 24" x 18"')).toBeNull();
  expect(size('Box dimensions: 90" x 40" x 36"')).toBeNull();
  expect(size('Mattress size: 60" x 80"')).toBeNull();
  expect(size('Drawer Depth: 14"')).toBeNull();
  expect(size('Shipping weight: 80 lbs, Package Height: 24"')).toBeNull();
});

it("reads a table without its tray, and an extendable one at its closed size", () => {
  const withTray = 'Rectangle Tray 20" L x 10" W x 1" H\nStorage Depth 2.5"\nGeneral Dimensions 20" L x 20" W x 17" H';
  expect(size(withTray)).toEqual([50.8, 50.8, 43.2]);
  const extended = "Extended Dimensions 79” L x 35.5” W x 29.5” H";
  expect(size(`General Dimensions 59” L x 35.5” W x 29.5” H\n${extended}`)).toEqual([149.9, 90.2, 74.9]);
  expect(size(extended)).toBeNull();
});

it("gives no size when a page lists several that disagree", () => {
  expect(size('Sofa: 84"W x 38"D x 34"H. Loveseat: 62"W x 38"D x 34"H.')).toEqual([null, 96.5, 86.4]);
  expect(size('Width: 84" ... Width: 62"')).toBeNull();
});

it("skips ranges and anything that can't be a piece of furniture", () => {
  expect(size('Height: 28" - 48" adjustable')).toBeNull();
  expect(size("Height: 2 in")).toBeNull();
  expect(size("Width: 9000 cm")).toBeNull();
});

it("never takes page layout for a size", () => {
  expect(size("width: 100%; height: 100%")).toBeNull();
  expect(size("width:40px;height:60px")).toBeNull();
  expect(size("width: 50vw; height: 20rem; max-width: 100 %")).toBeNull();
  expect(size("100% x 100%")).toBeNull();
});

it("reads feet and inches as one length", () => {
  expect(size("8'10\" x 11'10\"")).toEqual([360.7, 269.2, null]);
  expect(size("8′ 10″ × 11′ 10″")).toEqual([360.7, 269.2, null]);
  expect(size("2'7\" x 8'")).toEqual([243.8, 78.7, null]);
  expect(size("5 ft 3 in x 7 ft")).toEqual([213.4, 160, null]);
});

it("measures a bed the same way however its size is written", () => {
  const bed: Shape = { lengthwise: true };
  const queen = [160, 215.9, 114.3];
  for (const text of [
    '63"W x 85"L x 45"H',
    'Width: 63" Length: 85" Height: 45"',
    '63"W x 85"D x 45"H',
    "85 x 63 x 45 in",
    '63" wide, 85" long and 45" tall',
  ]) {
    expect(size(text, "in", bed), text).toEqual(queen);
  }
});

it("reads schema.org quantities", () => {
  expect(readQuantity({ value: "84", unitText: "cm" })).toBe(84);
  expect(readQuantity({ value: 200, unitText: "millimeters" })).toBe(20);
  expect(readQuantity("84 in")).toBe(213.4);
  expect(readQuantity("90 cm")).toBe(90);
  expect(readQuantity(84, "cm")).toBe(84);
});

it("reads an adjustable height at its tallest, or at its lowest if the tallest doesn't fit under a ceiling", () => {
  const range = { minValue: 185, unitText: "cm" };
  expect(readHeight({ ...range, maxValue: 240 })).toBe(240);
  expect(readHeight({ ...range, maxValue: 259 })).toBe(185);
  expect(readHeight({ ...range, value: 259, maxValue: 259 })).toBe(185);
  expect(readHeight("259 cm")).toBe(259);
});
