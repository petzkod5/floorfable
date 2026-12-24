import { basins, bathtub, counter, fridge, hob, island, plant, shower, sink, stairs, toilet } from "../fittings.ts";
import { bed, desk, fireplace, lowTable, nightstand, roundTable, rug, shelves, sofa, wardrobe } from "../furniture.ts";
import { doorAt, gapAt, innerWall, name, outerWalls, put, sliderAt, windowAt } from "../house.ts";
import type { House, Piece, Wall } from "../house.ts";

const OUTER: Wall[] = outerWalls(
  [
    [0, 0],
    [64, 0],
    [64, 34],
    [0, 34],
  ],
  {
    0: [windowAt(4, 7), windowAt(18, 3.5), windowAt(30.5, 5), windowAt(47, 10)],
    1: [windowAt(3.5, 6), windowAt(15.9, 4.6), windowAt(28.6, 4)],
    2: [sliderAt(4, 14), doorAt(29.7, "start", 1, 3.3), windowAt(42.5, 6.5), windowAt(54, 7)],
    3: [windowAt(5, 6), windowAt(16.7, 2.6), windowAt(24, 6)],
  },
);

const INNER: Wall[] = [
  innerWall([24, 0], [24, 34], gapAt(14.4, 3.2)),
  innerWall([24, 14], [0, 14], doorAt(3.9, "start", 1, 2.6), doorAt(10.6, "start", 1)),
  innerWall([0, 18], [24, 18], doorAt(8.6, "end", 1), doorAt(14.6, "start", 1)),
  innerWall([15, 14], [15, 0]),
  innerWall([13, 18], [13, 34]),
  innerWall([42, 0], [42, 34], gapAt(12, 10)),
];

const BEDROOMS: Piece[] = [
  put(bed(5.4), 7.5, 0.45),
  put(nightstand(), 3.95, 0.45),
  put(nightstand(), 11.05, 0.45),
  put(wardrobe(6.6), 14.79, 4.4, 1),
  put(bed(5.4), 0.45, 26, 3),
  put(nightstand(), 0.45, 22.45, 3),
  put(nightstand(), 0.45, 29.55, 3),
  put(wardrobe(5.4), 12.79, 25.6, 1),
  put(desk(4.6), 10, 33.55, 2),
  put(bed(3.6), 13.21, 26.6, 3),
  put(desk(4.4), 17.6, 33.55, 2),
  put(shelves(4.8), 23.79, 21.6, 1),
];

const WET_ROOM: Piece[] = [
  put(bathtub(), 19.5, 0.45),
  put(basins(5, 2), 15.21, 6.9, 3),
  put(toilet(), 15.21, 11.4, 3),
  put(shower(3.2, 3.2), 23.79, 10.4, 1),
];

const LIVING: Piece[] = [
  put(stairs(3.8, 13), 27.5, 0.6),
  put(plant(1.3), 28, 31.7),
  put(plant(1.3), 38.2, 31.7),
  put(counter(14), 51.5, 0.45),
  put(hob(), 46.8, 0.45),
  put(sink(), 52, 0.45),
  put(fridge(), 60, 0.45),
  put(island(8, 4), 50.5, 7.2),
  put(roundTable(1.9, 4), 59.6, 9.4),
  put(rug(11.5, 10), 53.6, 25),
  put(fireplace(), 63.55, 24.6, 1),
  put(sofa(8.4, 3), 45.8, 25, 3),
  put(lowTable(2.8, 4.4), 53, 25),
  put(sofa(3.2, 1), 55, 18.4),
  put(sofa(3.2, 1), 55, 31.6, 2),
  put(shelves(7.2), 42.21, 28.6, 3),
  put(plant(1.4), 61.6, 31.6),
];

export const LONG_HOUSE: House = {
  size: [64, 34],
  axes: { across: [0, 15, 24, 42, 64], down: [0, 14, 18, 34] },
  outer: OUTER,
  inner: INNER,
  pieces: [...BEDROOMS, ...WET_ROOM, ...LIVING],
  patterns: [{ corner: [15.2, 0.45], size: [8.6, 13.35], step: [1.2, 1.2] }],
  rooms: [
    name("Bedroom", 6, 11),
    name("Bath", 19.6, 6.6),
    name("Hall", 6, 16),
    name("Bedroom", 3.6, 20.8),
    name("Study", 18.4, 23.2),
    name("Kitchen", 49.5, 12.2),
    name("Living", 49.5, 16),
  ],
};
