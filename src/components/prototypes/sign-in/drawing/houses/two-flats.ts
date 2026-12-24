import {
  basins,
  bathtub,
  counter,
  fridge,
  hob,
  island,
  lift,
  plant,
  railing,
  shower,
  sink,
  stairs,
  toilet,
} from "../fittings.ts";
import { bed, lowTable, nightstand, roundTable, rug, sofa, table, wardrobe } from "../furniture.ts";
import { doorAt, innerWall, name, outerWalls, partyWall, put, sliderAt, windowAt } from "../house.ts";
import type { House, Opening, Pattern, Piece, Point, RoomName, Wall } from "../house.ts";

const WIDTH = 68;

const OUTER: Wall[] = outerWalls(
  [
    [0, 0],
    [WIDTH, 0],
    [WIDTH, 24],
    [60, 24],
    [60, 34],
    [8, 34],
    [8, 24],
    [0, 24],
  ],
  {
    0: [windowAt(3, 6), windowAt(14.5, 2.5), windowAt(22, 4), windowAt(42, 4), windowAt(51, 2.5), windowAt(59, 6)],
    1: [windowAt(4, 5), windowAt(16, 5)],
    2: [sliderAt(1, 6)],
    3: [windowAt(2, 5)],
    4: [windowAt(5, 8), doorAt(24.4, "start", 1, 3.2), windowAt(39, 8)],
    5: [windowAt(3, 5)],
    6: [sliderAt(1, 6)],
    7: [windowAt(3, 5), windowAt(15, 5)],
  },
);

const LEFT_WALLS: Wall[] = [
  innerWall([28, 13.5], [0, 13.5], doorAt(4, "end", 1), doorAt(9.9, "start", 1, 2.5), doorAt(16.4, "start", 1)),
  innerWall([12, 13.5], [12, 0]),
  innerWall([20, 13.5], [20, 0]),
  partyWall([28, 0], [28, 34], doorAt(26, "start", 1, 3)),
];

const LEFT_PIECES: Piece[] = [
  put(bed(5.4), 0.45, 6.5, 3),
  put(nightstand(), 0.45, 2.95, 3),
  put(nightstand(), 0.45, 10.05, 3),
  put(wardrobe(7), 11.79, 4.6, 1),
  put(bathtub(), 16, 0.45),
  put(toilet(), 12.21, 5.4, 3),
  put(basins(4.2, 2), 19.79, 6.6, 1),
  put(shower(3.2, 3.2), 12.21, 10, 3),
  put(bed(5), 24, 0.45),
  put(rug(9.6, 6.6), 5.6, 19.2),
  put(sofa(8, 3), 5.6, 13.9),
  put(lowTable(4.2, 2.2), 5.6, 19.2),
  put(sofa(3.2, 1), 13, 19.2, 1),
  put(table(6, 3, 2), 19.4, 20),
  put(fridge(), 10, 33.55, 2),
  put(counter(12.4), 17.75, 33.55, 2),
  put(sink(), 17, 33.55, 2),
  put(hob(), 22, 33.55, 2),
  put(island(7, 3), 17.2, 28, 2),
  put(railing(9.6), 0.1, 29.2, 3),
  put(railing(7.6), 3.8, 33.9, 2),
  put(roundTable(1.2, 3), 4, 28.8),
];

const LEFT_PATTERNS: Pattern[] = [
  { corner: [12.2, 0.45], size: [7.6, 12.85], step: [1.2, 1.2] },
  { corner: [0.3, 24.45], size: [7.25, 9.2], step: [7.25, 0.7] },
];

const LEFT_ROOMS: RoomName[] = [
  name("Bedroom", 4.6, 12),
  name("Bath", 16, 6.6),
  name("Living", 12.4, 16),
  name("Kitchen", 11, 28),
];

const CORE: Piece[] = [put(stairs(4.4, 13), 31, 0.7), put(lift(5, 5), 36.6, 9), put(plant(1.2), 30.4, 31.8)];

export const TWO_FLATS: House = {
  size: [WIDTH, 34],
  axes: { across: [0, 12, 28, 40, 56, WIDTH], down: [0, 13.5, 24, 34] },
  outer: OUTER,
  inner: LEFT_WALLS.flatMap((wall) => [wall, mirrorWall(wall)]),
  pieces: [...LEFT_PIECES.flatMap((piece) => [piece, mirrorPiece(piece)]), ...CORE],
  patterns: LEFT_PATTERNS.flatMap((pattern) => [pattern, mirrorPattern(pattern)]),
  rooms: LEFT_ROOMS.flatMap((room) => [room, { ...room, at: mirrorPoint(room.at) }]),
};

function mirrorPoint([x, y]: Point): Point {
  return [WIDTH - x, y];
}

function mirrorWall({ from, to, openings, ...rest }: Wall): Wall {
  const mirrored = openings.map((opening): Opening => ({ ...opening, side: opening.side === 1 ? -1 : 1 }));
  return { from: mirrorPoint(from), to: mirrorPoint(to), ...rest, openings: mirrored };
}

function mirrorPiece({ shape, at, turn }: Piece): Piece {
  return { shape, at: mirrorPoint(at), turn: -turn };
}

function mirrorPattern({ corner, size, step }: Pattern): Pattern {
  return { corner: [WIDTH - corner[0] - size[0], corner[1]], size, step };
}
