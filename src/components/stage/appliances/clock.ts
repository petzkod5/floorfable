import { PlaneGeometry } from "three";
import type { BufferGeometry } from "three";

import { finishPart } from "../products/part-shapes.ts";
import type { Triple } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { DISPLAY_GLOW } from "./surfaces.ts";

type Segment = { x: number; y: number; isLevel: boolean };

const TOP: Segment = { x: 0, y: 1, isLevel: true };
const MIDDLE: Segment = { x: 0, y: 0, isLevel: true };
const BOTTOM: Segment = { x: 0, y: -1, isLevel: true };
const UPPER_LEFT: Segment = { x: -1, y: 0.5, isLevel: false };
const UPPER_RIGHT: Segment = { x: 1, y: 0.5, isLevel: false };
const LOWER_LEFT: Segment = { x: -1, y: -0.5, isLevel: false };
const LOWER_RIGHT: Segment = { x: 1, y: -0.5, isLevel: false };

const ONE = [UPPER_RIGHT, LOWER_RIGHT];
const ZERO = [TOP, UPPER_LEFT, UPPER_RIGHT, LOWER_LEFT, LOWER_RIGHT, BOTTOM];
const EIGHT = [...ZERO, MIDDLE];
const EIGHT_PAST_TEN = [
  { x: -1.5, segments: ONE },
  { x: -0.65, segments: ZERO },
  { x: 0.65, segments: ZERO },
  { x: 1.5, segments: EIGHT },
];
const DIGIT = { width: 0.5, stroke: 0.13, apart: 0.8 };

export function clockLayer(at: Triple, height: number): Layer {
  const stroke = height * DIGIT.stroke;
  const digits = EIGHT_PAST_TEN.flatMap(({ x, segments }) =>
    segments.map((segment) => segmentAt([at[0] + x * height * DIGIT.apart, at[1], at[2]], segment, height)),
  );
  const colon = [-0.2, 0.2].map((up) => mark([at[0], at[1] + up * height, at[2]], [stroke, stroke]));
  return { ...DISPLAY_GLOW, parts: [...digits, ...colon] };
}

export function mark(at: Triple, [width, height]: [number, number]): BufferGeometry {
  return finishPart(new PlaneGeometry(width, height), at);
}

function segmentAt([x, y, z]: Triple, segment: Segment, height: number): BufferGeometry {
  const [stroke, width] = [height * DIGIT.stroke, height * DIGIT.width];
  const size: [number, number] = segment.isLevel ? [width - stroke, stroke] : [stroke, height / 2 - stroke / 2];
  return mark([x + (segment.x * width) / 2, y + (segment.y * height) / 2, z], size);
}
