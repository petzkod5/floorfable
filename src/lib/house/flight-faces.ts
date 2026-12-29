import { itemAt } from "../item-at.ts";
import { cornersOf } from "../plan/box.ts";
import { spotBetween } from "../plan/geometry.ts";
import type { Point } from "../plan/path.ts";
import { split } from "./cut.ts";
import { blockFaces, facingUp } from "./faces.ts";
import type { Face } from "./faces.ts";
import { FLOOR_THICKNESS } from "./level.ts";
import { isLanding, treadsOf } from "./ramps.ts";
import type { Ramp } from "./ramps.ts";

export type FlightFaces = { steps: Face[]; plaster: Face[] };
type Mark = { share: number; y: number };

export const LANDING_THICKNESS = 0.2;
const ON_THE_LINE = 1e-6;

export function flightFaces(ramps: Ramp[]): FlightFaces {
  const parts = ramps.map((ramp, index) => (isLanding(ramp) ? landingFaces(ramp) : bodyOf(ramps, index)));
  return { steps: parts.flatMap(({ steps }) => steps), plaster: parts.flatMap(({ plaster }) => plaster) };
}

function landingFaces({ box, high }: Ramp): FlightFaces {
  const [, ...others] = blockFaces(box, { bottom: high - LANDING_THICKNESS, top: high });
  return { steps: [facingUp(cornersOf(box), high)], plaster: others };
}

function bodyOf(ramps: Ramp[], index: number): FlightFaces {
  const ramp = itemAt(ramps, index);
  const { low, high } = ramp;
  const [underStart, underEnd] = [
    index === 0 ? FLOOR_THICKNESS : LANDING_THICKNESS,
    index === ramps.length - 1 ? FLOOR_THICKNESS : LANDING_THICKNESS,
  ];
  const whole = [
    { share: 0, y: low },
    { share: 1, y: high },
    { share: 1, y: high - underEnd },
    { share: 0, y: low - underStart },
  ];
  const body = index === 0 ? split(whole, ({ y }) => y - low, meet).inside : whole;
  const under = body.filter(({ share, y }) => y < low + (high - low) * share - ON_THE_LINE).toReversed();
  return {
    steps: treadsOf(ramp).flatMap((tread) => stepFaces(tread)),
    plaster: [...sidesOf(ramp, body), acrossFace(ramp, under)],
  };
}

function stepFaces(tread: Ramp): Face[] {
  const { box, low, high } = tread;
  const riser = acrossFace(tread, [
    { share: 0, y: high },
    { share: 0, y: low },
  ]);
  const triangle = [
    { share: 0, y: low },
    { share: 1, y: high },
    { share: 0, y: high },
  ];
  return [riser, facingUp(cornersOf(box), high), ...sidesOf(tread, triangle)];
}

function sidesOf(ramp: Ramp, marks: Mark[]): Face[] {
  return [marks.map((mark) => pointAt(ramp, mark, 0)), marks.map((mark) => pointAt(ramp, mark, 1)).toReversed()];
}

function acrossFace(ramp: Ramp, marks: Mark[]): Face {
  const [first, last] = [itemAt(marks, 0), itemAt(marks, -1)];
  return [pointAt(ramp, first, 0), pointAt(ramp, last, 0), pointAt(ramp, last, 1), pointAt(ramp, first, 1)];
}

function pointAt({ box }: Ramp, { share, y }: Mark, side: 0 | 1): Point {
  const corners = cornersOf(box);
  const [from, to] = side === 0 ? [0, 1] : [3, 2];
  return { ...spotBetween(itemAt(corners, from), itemAt(corners, to), share), y };
}

function meet(from: Mark, to: Mark, share: number): Mark {
  return { share: from.share + (to.share - from.share) * share, y: from.y + (to.y - from.y) * share };
}
