import sharp from "sharp";

export type Backdrop = "plain" | "empty-room" | "other";

type Colour = readonly number[];
type Edges = Readonly<Record<"top" | "bottom" | "left" | "right", readonly Colour[]>>;

const SIDE = 48;
const CHANNELS = 3;
const MAX_PIXELS = 64_000_000;
const SAME_COLOUR = 30;
const GRADUAL_STEP = 14;
const WALL_MEETS_FLOOR_WITHIN = 12;
const STANDS_OUT = 24;
const SMALLEST_PRODUCT = 0.02;
const PLACES = Array.from({ length: SIDE }, (_, place) => place);

export async function judgeBackdrop(picture: Buffer): Promise<Backdrop> {
  const rows = await shrink(picture);
  const edges = edgesOf(rows);
  const isClear =
    isGradual(edges.top) &&
    isGradual(edges.bottom) &&
    isWallAndFloor(edges.left) &&
    isWallAndFloor(edges.right) &&
    showsSomething(rows);
  if (!isClear) {
    return "other";
  }
  return isOneColour(Object.values(edges).flat()) ? "plain" : "empty-room";
}

async function shrink(picture: Buffer): Promise<Colour[][]> {
  const pixels = await sharp(picture, { limitInputPixels: MAX_PIXELS })
    .flatten({ background: "#ffffff" })
    .toColourspace("srgb")
    .resize(SIDE, SIDE, { fit: "fill" })
    .raw()
    .toBuffer();
  return PLACES.map((y) =>
    PLACES.map((x) => {
      const start = (y * SIDE + x) * CHANNELS;
      return [...pixels.subarray(start, start + CHANNELS)];
    }),
  );
}

function edgesOf(rows: readonly (readonly Colour[])[]): Edges {
  return {
    top: rows.at(0) ?? [],
    bottom: rows.at(-1) ?? [],
    left: rows.flatMap((row) => row.slice(0, 1)),
    right: rows.flatMap((row) => row.slice(-1)),
  };
}

function isGradual(edge: readonly Colour[]): boolean {
  return jumpsAlong(edge).length === 0;
}

function isWallAndFloor(edge: readonly Colour[]): boolean {
  const jumps = jumpsAlong(edge);
  return (jumps.at(-1) ?? 0) - (jumps.at(0) ?? 0) < WALL_MEETS_FLOOR_WITHIN;
}

function jumpsAlong(edge: readonly Colour[]): number[] {
  return edge.flatMap((colour, place) => {
    const before = edge[place - 1];
    return before && difference(colour, before) > GRADUAL_STEP ? [place] : [];
  });
}

function isOneColour(colours: readonly Colour[]): boolean {
  const mean = Array.from({ length: CHANNELS }, (_, channel) => {
    const total = colours.reduce((sum, colour) => sum + (colour[channel] ?? 0), 0);
    return total / colours.length;
  });
  return colours.every((colour) => difference(colour, mean) <= SAME_COLOUR);
}

function showsSomething(rows: readonly (readonly Colour[])[]): boolean {
  const outstanding = rows.flatMap((row) => {
    const [left = [], right = []] = [row.at(0), row.at(-1)];
    return row.filter((colour, x) => difference(colour, between(left, right, x / (SIDE - 1))) > STANDS_OUT);
  });
  return outstanding.length >= SMALLEST_PRODUCT * SIDE * SIDE;
}

function between(left: Colour, right: Colour, share: number): Colour {
  return left.map((value, channel) => value + ((right[channel] ?? value) - value) * share);
}

function difference(one: Colour, other: Colour): number {
  return Math.max(...one.map((value, channel) => Math.abs(value - (other[channel] ?? 0))));
}
