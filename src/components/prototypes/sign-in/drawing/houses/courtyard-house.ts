import { basins, bathtub, counter, fridge, hob, plant, shower, sink, toilet, tree } from "../fittings.ts";
import {
  bed,
  cornerSofa,
  desk,
  lounger,
  lowTable,
  nightstand,
  rug,
  shelves,
  sofa,
  table,
  wardrobe,
} from "../furniture.ts";
import { doorAt, gapAt, innerWall, name, outerWalls, put, sliderAt, windowAt } from "../house.ts";
import type { House, Piece, Wall } from "../house.ts";

const OUTER: Wall[] = outerWalls(
  [
    [0, 0],
    [66, 0],
    [66, 36],
    [44, 36],
    [44, 10],
    [22, 10],
    [22, 36],
    [0, 36],
  ],
  {
    0: [windowAt(4, 8), windowAt(24.4, 4.4), doorAt(31.3, "start", 1, 3.4), windowAt(37.2, 4.4), windowAt(53, 9)],
    1: [windowAt(3.5, 6), windowAt(15.2, 3.2), windowAt(25.5, 6)],
    2: [windowAt(6, 8), windowAt(18.7, 2.5)],
    3: [windowAt(3, 6), sliderAt(12, 10)],
    4: [sliderAt(6, 10)],
    5: [sliderAt(4, 10), windowAt(18.5, 5)],
    6: [windowAt(5, 11)],
    7: [windowAt(5, 7), windowAt(26, 6)],
  },
);

const INNER: Wall[] = [
  innerWall([22, 16], [0, 16], gapAt(4, 10)),
  innerWall([22, 0], [22, 10], gapAt(2.5, 5.5)),
  innerWall([44, 0], [44, 10], gapAt(3, 4.5)),
  innerWall([48, 0], [48, 36], doorAt(9.2, "end", -1), doorAt(14, "start", -1, 2.6), doorAt(22.2, "start", -1)),
  innerWall([48, 13], [66, 13]),
  innerWall([48, 21], [66, 21], doorAt(10, "start", -1, 2.6)),
  innerWall([57, 13], [57, 21]),
];

const DAY_WING: Piece[] = [
  put(counter(13.2), 7.1, 0.45),
  put(counter(9), 0.45, 7.06, 3),
  put(hob(), 10.6, 0.45),
  put(sink(), 0.45, 7, 3),
  put(fridge(), 15.4, 0.45),
  put(table(8, 3.4, 3), 12.4, 9.4),
  put(plant(1.4), 2.6, 13.8),
  put(shelves(6.8), 4, 16.21),
  put(rug(10, 9), 9.4, 26),
  put(cornerSofa(11, 8), 0.7, 27.8, 3),
  put(lowTable(3.4, 4), 7.4, 25.6),
  put(sofa(3.2, 1), 16.8, 23.6, 1),
  put(sofa(3.2, 1), 16.8, 28.4, 1),
  put(plant(1.4), 19.8, 33.8),
];

const COURTYARD: Piece[] = [
  put(plant(1.2), 28.6, 1.9),
  put(tree(3.6), 27.6, 32.8),
  put(lounger(), 36.4, 29.6),
  put(lounger(), 39.6, 29.6),
];

const NIGHT_WING: Piece[] = [
  put(bed(5.4), 65.55, 6.5, 1),
  put(nightstand(), 65.55, 2.95, 1),
  put(nightstand(), 65.55, 10.05, 1),
  put(desk(5), 52.4, 0.45),
  put(wardrobe(7.6), 56.6, 12.79, 2),
  put(basins(4.6, 2), 54, 13.21),
  put(bathtub(), 53.9, 20.79, 2),
  put(toilet(), 49.7, 20.79, 2),
  put(shower(3.4, 3.4), 63.6, 13.21),
  put(basins(3.6, 1), 59.4, 13.21),
  put(toilet(), 65.55, 19, 1),
  put(wardrobe(5.4), 48.21, 29.2, 3),
  put(bed(5.4), 65.55, 28.5, 1),
  put(nightstand(), 65.55, 24.95, 1),
  put(nightstand(), 65.55, 32.05, 1),
  put(plant(1.3), 50.2, 34),
];

export const COURTYARD_HOUSE: House = {
  size: [66, 36],
  axes: { across: [0, 22, 44, 48, 66], down: [0, 13, 21, 36] },
  outer: OUTER,
  inner: INNER,
  pieces: [...DAY_WING, ...COURTYARD, ...NIGHT_WING],
  patterns: [
    { corner: [22.45, 10.45], size: [21.1, 25.55], step: [3.015, 3.015] },
    { corner: [48.2, 13.2], size: [8.6, 7.6], step: [1.2, 1.2] },
    { corner: [57.2, 13.2], size: [8.35, 7.6], step: [1.2, 1.2] },
  ],
  rooms: [
    name("Kitchen", 18.4, 13.8),
    name("Living", 12.6, 19.4),
    name("Bedroom", 53.6, 7.4),
    name("Bath", 53.4, 16.6),
    name("Bedroom", 54.8, 24.4),
  ],
};
