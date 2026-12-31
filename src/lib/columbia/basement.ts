import type { Tracing } from "../plan/tracing.ts";

export const COLUMBIA_BASEMENT: Tracing = {
  problem: null,
  measurements: [
    { meters: 10.668, line: [208, 710, 1650, 710] },
    { meters: 4.877, line: [730, 207, 730, 867] },
  ],
  guessed_width: null,
  outer_walls: [
    [182, 180, 1676, 180, 26],
    [1676, 180, 1676, 1152, 26],
    [1676, 1152, 867, 1152, 26],
    [867, 1152, 867, 1633, 26],
    [867, 1633, 182, 1633, 26],
    [182, 1633, 182, 180, 26],
  ],
  inner_walls: [
    [182, 873, 525, 873, 14],
    [333, 1019, 533, 1019, 14],
    [182, 1171, 466, 1171, 14],
  ],
  doors: [],
  windows: [[1676, 285, 1676, 449]],
  passages: [],
  rooms: [
    { name: "Basement", kind: "other", outline: [182, 180, 1676, 180, 1676, 873, 182, 873] },
    { name: "Basement stairs", kind: "hallway", outline: [182, 873, 533, 873, 533, 1171, 182, 1171] },
    { name: "Mechanical", kind: "other", outline: [533, 873, 1676, 873, 1676, 1152, 867, 1152, 867, 1171, 533, 1171] },
    { name: "Unfinished storage", kind: "other", outline: [182, 1171, 867, 1171, 867, 1633, 182, 1633] },
  ],
  stairs: [{ way: "up", width: 115, path: [590, 950, 260, 950, 260, 1090, 480, 1090] }],
  notes: [],
};
