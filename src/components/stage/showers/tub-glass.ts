import type { BufferGeometry } from "three";

import type { ShownShower } from "../../../lib/plan/furniture/catalog.ts";
import { frontOf, insideOf, POST } from "../../../lib/plan/furniture/shower-layout.ts";
import type { Stretch } from "../../../lib/plan/furniture/shower-layout.ts";
import { TUB_HEIGHT } from "../../../lib/plan/furniture/tubs.ts";
import { box } from "../products/part-shapes.ts";
import { doorParts, SLIDING_RAIL } from "./shower-frame.ts";
import { GLASS, RAIL } from "./shower-layout.ts";
import type { Block } from "./shower-layout.ts";

export function tubPanes(tub: ShownShower): Block[] {
  const { fixed, door, apart } = frontOf(withShowerFront(tub));
  const { front } = insideOf(tub);
  const bottom = TUB_HEIGHT + RAIL.bottom;
  const tall = tub.height - RAIL.top - bottom;
  const paneAt = ({ from, to }: Stretch, z: number): Block => ({
    size: [to - from, tall, GLASS],
    at: [(from + to) / 2, bottom, z],
  });
  return [
    ...(fixed && tub.entrance !== "tub" ? [paneAt(fixed, front - apart)] : []),
    ...(door ? [paneAt(door, front + apart)] : []),
  ];
}

export function tubFrame(tub: ShownShower): BufferGeometry[] {
  const { from, to } = insideOf(tub);
  const { fixed } = frontOf(withShowerFront(tub));
  if (tub.entrance === "tub-sliding") {
    const posts = [from, to - POST].map((start) => postAt(tub, start));
    return [...posts, ...rails(tub, { from, to }, SLIDING_RAIL), ...doorParts(withShowerFront(tub))];
  }
  if (tub.entrance === "tub" || !fixed) {
    return [];
  }
  const post = tub.fixedSide === "left" ? from : to - POST;
  return [postAt(tub, post), ...rails(tub, fixed, POST * 0.8)];
}

function rails(tub: ShownShower, { from, to }: Stretch, deep: number): BufferGeometry[] {
  const { front } = insideOf(tub);
  const [length, x] = [to - from, (from + to) / 2];
  return [
    box([length, RAIL.bottom, deep], [x, TUB_HEIGHT, front]),
    box([length, RAIL.top, deep], [x, tub.height - RAIL.top, front]),
  ];
}

function postAt(tub: ShownShower, start: number): BufferGeometry {
  const { front } = insideOf(tub);
  return box([POST, tub.height - TUB_HEIGHT, POST], [start + POST / 2, TUB_HEIGHT, front]);
}

function withShowerFront(tub: ShownShower): ShownShower {
  return { ...tub, entrance: tub.entrance === "tub-sliding" ? "sliding" : "open" };
}
