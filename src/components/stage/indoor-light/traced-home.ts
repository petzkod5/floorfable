import type { z } from "zod";

import type { Chart } from "./chart.ts";
import type { Point, Points } from "./find-points.ts";
import type { tracedSchema } from "./messages.ts";

export type TracedHome = z.infer<typeof tracedSchema>;

const NUMBERS_EACH = 5;

export function packPoints({ list, links }: Points): Pick<TracedHome, "places" | "right" | "below"> {
  const places = new Float64Array(list.length * NUMBERS_EACH);
  for (const [index, { spot, at, surface }] of list.entries()) {
    places.set([spot, surface, ...at], index * NUMBERS_EACH);
  }
  return { places, ...links };
}

export function unpackPoints({ charts, places, right, below }: TracedHome): Points {
  const list = Array.from({ length: places.length / NUMBERS_EACH }, (_, index) => pointAt(charts, places, index));
  return { list: list.filter((point) => point !== null), links: { right, below } };
}

function pointAt(charts: (Chart | null)[], places: Float64Array, index: number): Point | null {
  const [spot = 0, surface = 0, x = 0, y = 0, z = 0] = places.subarray(index * NUMBERS_EACH);
  const chart = charts[surface];
  return chart ? { spot, at: [x, y, z], chart, surface } : null;
}
