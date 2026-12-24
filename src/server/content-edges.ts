import sharp from "sharp";

export type Pixels = { data: Uint8Array; width: number; height: number; channels: 1 | 2 | 3 | 4 };
export type Edges = { left: number; top: number; right: number; bottom: number };
type Span = { first: number; last: number };
type Run = { from: number; to: number };
type Search = { pixels: Pixels; marks: Uint8Array[]; blankRow: Uint8Array; looksLeft: number };
type Finder = (search: Search, y: number, channel: number, run: Run) => number | null;

const SHADES = 256;
const LIGHTER = 16;
const DARKER = 1;
const MOST_OF_NINE = 5;
const MAX_LOOKS = 40_000_000;
const LOOKS_PER_ROW = 100;
const LOOKS_PER_SQUARE = 5;

export async function findContentEdges(pixels: Pixels, threshold: number, maxLooks = MAX_LOOKS): Promise<Edges> {
  return lookInwards(pixels, threshold, maxLooks) ?? (await trimWithSharp(pixels, threshold));
}

async function trimWithSharp({ data, width, height, channels }: Pixels, threshold: number): Promise<Edges> {
  const { info } = await sharp(data, { raw: { width, height, channels } })
    .trim({ threshold })
    .toBuffer({ resolveWithObject: true });
  const left = Math.abs(info.trimOffsetLeft ?? 0);
  const top = Math.abs(info.trimOffsetTop ?? 0);
  return { left, top, right: left + info.width - 1, bottom: top + info.height - 1 };
}

function lookInwards(pixels: Pixels, threshold: number, maxLooks: number): Edges | null {
  const { data, width, height, channels } = pixels;
  const background = data.subarray(0, channels);
  const blankRow = Buffer.alloc(width * channels, background);
  const search: Search = { pixels, marks: markShades(background, threshold), blankRow, looksLeft: maxLooks };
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
  return search.looksLeft > 0 ? (edges ?? { left: 0, top: 0, right: width - 1, bottom: height - 1 }) : null;
}

function markShades(background: Uint8Array, threshold: number): Uint8Array[] {
  return Array.from(background, (blank) =>
    Uint8Array.from({ length: SHADES }, (_, shade) => {
      if (Math.abs(shade - blank) <= threshold) {
        return 0;
      }
      return shade > blank ? LIGHTER : DARKER;
    }),
  );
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
  const { pixels, blankRow } = search;
  const start = y * blankRow.length;
  search.looksLeft -= LOOKS_PER_ROW;
  const isBlank = Buffer.compare(blankRow, pixels.data.subarray(start, start + blankRow.length)) === 0;
  return isBlank ? null : findSpan(search, y, { first: 0, last: pixels.width - 1 }, findSpot);
}

function findSpan(search: Search, y: number, { first, last }: Span, find: Finder): Span | null {
  const start = findNearest(search, y, { from: first, to: last }, find);
  const end = start === null ? null : findNearest(search, y, { from: last, to: start }, find);
  return start === null || end === null ? null : { first: start, last: end };
}

function findNearest(search: Search, y: number, { from, to }: Run, find: Finder): number | null {
  let nearest: number | null = null;
  for (let channel = 0; channel < search.pixels.channels; channel += 1) {
    nearest = find(search, y, channel, { from, to: nearest ?? to }) ?? nearest;
  }
  return nearest;
}

function planSteps(search: Search, { from, to }: Run, price: number): { step: number; end: number } {
  const step = from <= to ? 1 : -1;
  const affordable = Math.min(Math.abs(to - from) + 1, Math.max(0, Math.ceil(search.looksLeft / price)));
  return { step, end: from + step * affordable };
}

function findSpot(search: Search, y: number, channel: number, run: Run): number | null {
  const { data, width, channels } = search.pixels;
  const shades = search.marks[channel] ?? new Uint8Array(SHADES);
  const start = y * width * channels + channel;
  const { step, end } = planSteps(search, run, 1);
  let x = run.from;
  while (x !== end && shades[data[start + x * channels] ?? 0] === 0) {
    x += step;
  }
  search.looksLeft -= Math.abs(x - run.from);
  return x === end ? null : x;
}

function findContent(search: Search, y: number, channel: number, run: Run): number | null {
  const countAt = stainCounter(search, y, channel);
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

function stainCounter({ pixels, marks }: Search, y: number, channel: number): (column: number) => number {
  const { data, width, height, channels } = pixels;
  const shades = marks[channel] ?? new Uint8Array(SHADES);
  const above = Math.max(0, y - 1) * width;
  const here = y * width;
  const below = Math.min(height - 1, y + 1) * width;
  const markAt = (pixel: number): number => shades[data[pixel * channels + channel] ?? 0] ?? 0;
  return (column) => {
    const x = Math.min(width - 1, Math.max(0, column));
    return markAt(above + x) + markAt(here + x) + markAt(below + x);
  };
}

function isMostlyStained(count: number): boolean {
  return count % LIGHTER >= MOST_OF_NINE || count >= MOST_OF_NINE * LIGHTER;
}
