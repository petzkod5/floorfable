import sharp from "sharp";

import type { Size } from "./open-picture.ts";

export type Layer = Size & { shades: Uint8Array; background: number };
export type Edges = { left: number; top: number; right: number; bottom: number };
type Span = { first: number; last: number };
type Run = { from: number; to: number };
type Search = { layer: Layer; marks: Uint8Array; blankRow: Uint8Array; looksLeft: number };
type Finder = (search: Search, y: number, run: Run) => number | null;

const SHADES = 256;
const THRESHOLD = 20;
const LIGHTER = 16;
const DARKER = 1;
const MOST_OF_NINE = 5;
const MAX_LOOKS = 40_000_000;
const LOOKS_PER_ROW = 100;
const LOOKS_PER_SQUARE = 5;

export async function findContentEdges(layer: Layer, maxLooks = MAX_LOOKS): Promise<Edges | null> {
  const blankRow = Buffer.alloc(layer.width, layer.background);
  const search: Search = { layer, marks: markShades(layer.background), blankRow, looksLeft: maxLooks };
  const edges = lookInwards(search);
  return search.looksLeft > 0 ? edges : trimWithSharp(layer);
}

async function trimWithSharp({ shades, background, width, height }: Layer): Promise<Edges> {
  const { info } = await sharp(shades, { raw: { width, height, channels: 1 } })
    .trim({ threshold: THRESHOLD, background: { r: background, g: background, b: background } })
    .toBuffer({ resolveWithObject: true });
  const left = Math.abs(info.trimOffsetLeft ?? 0);
  const top = Math.abs(info.trimOffsetTop ?? 0);
  return { left, top, right: left + info.width - 1, bottom: top + info.height - 1 };
}

function lookInwards(search: Search): Edges | null {
  const { width, height } = search.layer;
  let edges: Edges | null = null;
  let above: Span | null = null;
  let here = findSpots(search, 0);
  for (let y = 0; y < height && search.looksLeft > 0; y += 1) {
    const below = y + 1 < height ? findSpots(search, y + 1) : null;
    const around = joinSpans([above, here, below]);
    const content = around && findSpan(search, y, widen(around, width), findContent);
    edges = content ? addRow(edges, content, y) : edges;
    above = here;
    here = below;
  }
  return edges;
}

function markShades(background: number): Uint8Array {
  return Uint8Array.from({ length: SHADES }, (_, shade) => {
    if (Math.abs(shade - background) <= THRESHOLD) {
      return 0;
    }
    return shade > background ? LIGHTER : DARKER;
  });
}

function addRow(edges: Edges | null, { first, last }: Span, y: number): Edges {
  const { left, top, right } = edges ?? { left: first, top: y, right: last };
  return { left: Math.min(left, first), top, right: Math.max(right, last), bottom: y };
}

function joinSpans(spans: (Span | null)[]): Span | null {
  let joined: Span | null = null;
  for (const span of spans) {
    if (span) {
      const { first, last }: Span = joined ?? span;
      joined = { first: Math.min(first, span.first), last: Math.max(last, span.last) };
    }
  }
  return joined;
}

function widen({ first, last }: Span, width: number): Span {
  return { first: Math.max(0, first - 1), last: Math.min(width - 1, last + 1) };
}

function findSpots(search: Search, y: number): Span | null {
  const { layer, blankRow } = search;
  const start = y * layer.width;
  search.looksLeft -= LOOKS_PER_ROW;
  const isBlank = Buffer.compare(blankRow, layer.shades.subarray(start, start + layer.width)) === 0;
  return isBlank ? null : findSpan(search, y, { first: 0, last: layer.width - 1 }, findSpot);
}

function findSpan(search: Search, y: number, { first, last }: Span, find: Finder): Span | null {
  const start = find(search, y, { from: first, to: last });
  const end = start === null ? null : find(search, y, { from: last, to: start });
  return start === null || end === null ? null : { first: start, last: end };
}

function planSteps(search: Search, { from, to }: Run, price: number): { step: number; end: number } {
  const step = from <= to ? 1 : -1;
  const affordable = Math.min(Math.abs(to - from) + 1, Math.max(0, Math.ceil(search.looksLeft / price)));
  return { step, end: from + step * affordable };
}

function findSpot(search: Search, y: number, run: Run): number | null {
  const { layer, marks } = search;
  const start = y * layer.width;
  const { step, end } = planSteps(search, run, 1);
  let x = run.from;
  while (x !== end && marks[layer.shades[start + x] ?? 0] === 0) {
    x += step;
  }
  search.looksLeft -= Math.abs(x - run.from);
  return x === end ? null : x;
}

function findContent(search: Search, y: number, run: Run): number | null {
  const countAt = stainCounter(search, y);
  const { step, end } = planSteps(search, run, LOOKS_PER_SQUARE);
  let x = run.from;
  let behind = countAt(x - step);
  let middle = countAt(x);
  let ahead = countAt(x + step);
  while (x !== end && !isMostlyStained(behind + middle + ahead)) {
    x += step;
    behind = middle;
    middle = ahead;
    ahead = countAt(x + step);
  }
  search.looksLeft -= Math.abs(x - run.from) * LOOKS_PER_SQUARE;
  return x === end ? null : x;
}

function stainCounter({ layer, marks }: Search, y: number): (column: number) => number {
  const { shades, width, height } = layer;
  const above = Math.max(0, y - 1) * width;
  const here = y * width;
  const below = Math.min(height - 1, y + 1) * width;
  const markAt = (pixel: number): number => marks[shades[pixel] ?? 0] ?? 0;
  return (column) => {
    const x = Math.min(width - 1, Math.max(0, column));
    return markAt(above + x) + markAt(here + x) + markAt(below + x);
  };
}

function isMostlyStained(count: number): boolean {
  return count % LIGHTER >= MOST_OF_NINE || count >= MOST_OF_NINE * LIGHTER;
}
