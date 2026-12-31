import type { Spot } from "../../lib/plan/geometry.ts";
import { fillShape } from "./paper.ts";
import type { Ink, Paper } from "./paper.ts";

const GLYPHS = new Map([
  ["0", ["111", "101", "101", "101", "111"]],
  ["1", ["010", "110", "010", "010", "111"]],
  ["2", ["111", "001", "111", "100", "111"]],
  ["3", ["111", "001", "111", "001", "111"]],
  ["4", ["101", "101", "111", "001", "001"]],
  ["5", ["111", "100", "111", "001", "111"]],
  ["6", ["111", "100", "111", "101", "111"]],
  ["7", ["111", "001", "010", "010", "010"]],
  ["8", ["111", "101", "111", "101", "111"]],
  ["9", ["111", "101", "111", "001", "111"]],
  ["R", ["110", "101", "110", "101", "101"]],
]);
const GLYPH_WIDTH = 4;
const GLYPH_HEIGHT = 5;

type Mark = { text: string; middle: Spot; dot: number; ink: Ink };

export function writeMark(paper: Paper, { text, middle, dot, ink }: Mark): void {
  const left = Math.round(middle.x - ((text.length * GLYPH_WIDTH - 1) * dot) / 2);
  const top = Math.round(middle.z - (GLYPH_HEIGHT * dot) / 2);
  for (const [index, letter] of lettersOf(text).entries()) {
    const corner = { x: left + index * GLYPH_WIDTH * dot, z: top };
    for (const { x, z } of dotsOf(letter)) {
      fillShape(paper, squareAt({ x: corner.x + x * dot, z: corner.z + z * dot }, dot), ink);
    }
  }
}

function dotsOf(letter: string): Spot[] {
  return (GLYPHS.get(letter) ?? []).flatMap((row, z) =>
    lettersOf(row).flatMap((bit, x) => (bit === "1" ? [{ x, z }] : [])),
  );
}

function lettersOf(text: string): string[] {
  return Array.from(text, (letter) => letter);
}

function squareAt({ x, z }: Spot, side: number): Spot[] {
  return [
    { x, z },
    { x: x + side, z },
    { x: x + side, z: z + side },
    { x, z: z + side },
  ];
}
