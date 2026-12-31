import type { ArrangedPiece } from "../arrangement.ts";
import type { Place } from "../plan/furniture/arrange.ts";
import { linesUpByItself } from "../plan/furniture/cabinet-joints.ts";
import { round, roundAngle } from "./tidy.ts";

type Tidying = { tidyPlace: (place: Place) => Place; tidyLength: (meters: number) => number };

const HALF_TURN = 180;
const TENTHS_OF_MILLIMETERS = 10_000;
const THOUSANDTHS_OF_DEGREES = 1000;

export function tidyingFor(piece: ArrangedPiece): Tidying {
  const [perMeter, perDegree] = linesUpByItself(piece) ? [TENTHS_OF_MILLIMETERS, THOUSANDTHS_OF_DEGREES] : [];
  const tidyLength = (meters: number): number => round(meters, perMeter);
  return {
    tidyLength,
    tidyPlace: ({ at, angle }) => ({
      at: { x: tidyLength(at.x), z: tidyLength(at.z) },
      angle: roundAngle((angle * HALF_TURN) / Math.PI, perDegree),
    }),
  };
}
