import type { Reply } from "../server/reply.ts";

export const oneRoom: Reply = {
  problem: null,
  measurements: [{ meters: 4, line: [10, 5, 410, 5] }],
  guessed_width: null,
  outer_walls: [
    [10, 10, 410, 10, 20],
    [410, 10, 410, 310, 20],
    [410, 310, 10, 310, 20],
    [10, 310, 10, 10, 20],
  ],
  inner_walls: [],
  doors: [
    [100, 310, 190, 310],
    [5, 5, 5],
  ],
  windows: [[100, 10, 200, 10]],
  passages: [],
  stairs: [{ way: "up", width: 60, path: [300, 260, 300, 60] }],
  rooms: [{ name: "Studio", kind: "living", outline: [10, 10, 410, 10, 410, 310, 10, 310] }],
  notes: [],
};

export const doubtfulRoom: Reply = { ...oneRoom, doors: [[100, 150, 190, 150]] };

export const noPlan: Reply = {
  ...oneRoom,
  problem: "This is a photo of a cat.",
  outer_walls: [],
  doors: [],
  windows: [],
  stairs: [],
  rooms: [],
};
