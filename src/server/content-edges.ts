export type Pixels = { data: Uint8Array; width: number; height: number; channels: 1 | 2 | 3 | 4 };
export type Edges = { left: number; top: number; right: number; bottom: number };
type Span = { first: number; last: number };
type Run = { from: number; to: number };
type Row = { pixels: Pixels; marks: Uint8Array[]; y: number };
type Search = (row: Row, channel: number, run: Run) => number | null;

const SHADES = 256;
const LIGHTER = 16;
const DARKER = 1;
const MOST_OF_NINE = 5;

export function findContentEdges(pixels: Pixels, threshold: number): Edges | null {
  const { width, height } = pixels;
  const marks = markShades(pixels, threshold);
  const rows = Array.from({ length: height }, (_, y) => ({ pixels, marks, y }));
  const spots = rows.map((row) => findSpan(row, { first: 0, last: width - 1 }, findSpot));
  const spans = rows.flatMap((row) => {
    const { y } = row;
    const around = joinSpans(spots.slice(Math.max(0, y - 1), y + 2));
    const span = around && findSpan(row, widen(around, width), findContent);
    return span ? [{ ...span, y }] : [];
  });
  const sides = joinSpans(spans);
  const [top, bottom] = [spans.at(0), spans.at(-1)];
  return sides && top && bottom ? { left: sides.first, top: top.y, right: sides.last, bottom: bottom.y } : null;
}

function markShades({ data, channels }: Pixels, threshold: number): Uint8Array[] {
  return Array.from(data.subarray(0, channels), (background) =>
    Uint8Array.from({ length: SHADES }, (_, shade) => {
      if (Math.abs(shade - background) <= threshold) {
        return 0;
      }
      return shade > background ? LIGHTER : DARKER;
    }),
  );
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

function findSpan(row: Row, { first, last }: Span, search: Search): Span | null {
  const start = findNearest(row, { from: first, to: last }, search);
  const end = start === null ? null : findNearest(row, { from: last, to: start }, search);
  return start === null || end === null ? null : { first: start, last: end };
}

function findNearest(row: Row, { from, to }: Run, search: Search): number | null {
  let nearest: number | null = null;
  for (let channel = 0; channel < row.pixels.channels; channel += 1) {
    nearest = search(row, channel, { from, to: nearest ?? to }) ?? nearest;
  }
  return nearest;
}

function findSpot({ pixels, marks, y }: Row, channel: number, { from, to }: Run): number | null {
  const { data, width, channels } = pixels;
  const shades = marks[channel] ?? new Uint8Array(SHADES);
  const start = y * width * channels + channel;
  const step = from <= to ? 1 : -1;
  for (let x = from; x !== to + step; x += step) {
    if (shades[data[start + x * channels] ?? 0] !== 0) {
      return x;
    }
  }
  return null;
}

function findContent({ pixels, marks, y }: Row, channel: number, { from, to }: Run): number | null {
  const { data, width, height, channels } = pixels;
  const shades = marks[channel] ?? new Uint8Array(SHADES);
  const markAt = (x: number, row: number): number => shades[data[(row * width + x) * channels + channel] ?? 0] ?? 0;
  const above = Math.max(0, y - 1);
  const below = Math.min(height - 1, y + 1);
  const countInColumn = (column: number): number => {
    const x = Math.min(width - 1, Math.max(0, column));
    return markAt(x, above) + markAt(x, y) + markAt(x, below);
  };
  const step = from <= to ? 1 : -1;
  for (let x = from; x !== to + step; x += step) {
    const count = countInColumn(x - 1) + countInColumn(x) + countInColumn(x + 1);
    if (count % LIGHTER >= MOST_OF_NINE || count >= MOST_OF_NINE * LIGHTER) {
      return x;
    }
  }
  return null;
}
