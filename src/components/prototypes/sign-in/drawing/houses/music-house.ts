import { basins, bathtub, counter, fridge, hob, island, plant, sink, stairs, tree } from "../fittings.ts";
import { desk, grandPiano, lowTable, roundRug, roundTable, rug, shelves, sofa } from "../furniture.ts";
import { doorAt, gapAt, innerWall, name, outerWalls, put, sliderAt, windowAt } from "../house.ts";
import type { House, Piece, Wall } from "../house.ts";

const OUTER: Wall[] = outerWalls(
  [
    [0, 0],
    [58, 0],
    [66, 8],
    [66, 20],
    [58, 28],
    [20, 28],
    [20, 34],
    [0, 34],
  ],
  {
    0: [windowAt(4, 10), windowAt(24, 3), windowAt(34.5, 5), windowAt(46, 9)],
    1: [windowAt(2, 7.3)],
    2: [windowAt(2, 8)],
    3: [windowAt(2, 7.3)],
    4: [sliderAt(2.5, 9.5), doorAt(24.7, "start", 1, 3.3)],
    6: [windowAt(6, 9)],
    7: [windowAt(4, 7), windowAt(22, 8)],
  },
);

const INNER: Wall[] = [
  innerWall([20, 0], [20, 28], gapAt(5, 6)),
  innerWall([20, 19], [0, 19], doorAt(2.7, "start", -1)),
  innerWall([20, 12], [43, 12], doorAt(7.6, "end", -1), gapAt(14, 4)),
  innerWall([31.5, 0], [31.5, 12]),
  innerWall([43, 0], [43, 28], gapAt(1.6, 5)),
];

const LEFT_WING: Piece[] = [
  put(counter(15.8), 8.5, 0.45),
  put(sink(), 8.6, 0.45),
  put(hob(), 14, 0.45),
  put(fridge(), 18, 0.45),
  put(island(8, 4), 9, 6),
  put(roundTable(2.5, 6), 8, 14.2),
  put(shelves(12), 6.8, 19.21),
  put(desk(6.4), 0.45, 26.5, 3),
  put(rug(8, 7.6), 13, 28.4),
  put(sofa(6.6, 2), 19.4, 28.4, 1),
  put(lowTable(2.2, 3.4), 13, 28.4),
  put(plant(1.4), 2.2, 32),
];

const MIDDLE: Piece[] = [
  put(bathtub(), 27, 0.45),
  put(basins(4.4, 1), 22, 0.45),
  put(stairs(3.8, 12), 33.8, 0.6),
  put(tree(2.9), 25, 32),
  put(tree(2.3), 38.6, 31.4),
];

const MUSIC_ROOM: Piece[] = [
  put(roundRug(7.4), 54.6, 14),
  put(grandPiano(), 61.6, 14, 1),
  put(sofa(8, 3), 43.9, 14.2, 3),
  put(sofa(3.2, 1), 50.2, 3.4, -0.3),
  put(sofa(3.2, 1), 50.2, 24.6, 2.3),
  put(plant(1.4), 60, 5.4),
  put(plant(1.4), 60, 22.6),
  put(shelves(4.8), 43.21, 23.8, 3),
];

export const MUSIC_HOUSE: House = {
  size: [66, 34],
  axes: { across: [0, 20, 43, 58, 66], down: [0, 19, 28, 34] },
  outer: OUTER,
  inner: INNER,
  pieces: [...LEFT_WING, ...MIDDLE, ...MUSIC_ROOM],
  patterns: [{ corner: [30, 28.45], size: [3.3, 5.55], step: [3.3, 1.11] }],
  rooms: [name("Kitchen", 15.8, 14.4), name("Study", 7.4, 23), name("Music room", 55.6, 25)],
};
