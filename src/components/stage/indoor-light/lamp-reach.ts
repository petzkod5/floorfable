import type { Changes } from "./changes.ts";
import { along } from "./chart.ts";
import type { PlacedLamp, Triple } from "./chart.ts";
import type { HomeTracer } from "./home-tracer.ts";
import { hasSameContent } from "./same-content.ts";

const AROUND = 40;
const UPWARD = 20;
const PARTS = AROUND * UPWARD;
const LEEWAY = 1;
const SPOTS_ACROSS: Triple[] = [
  [0, 0, 0],
  [0.6, 0, 0],
  [-0.6, 0, 0],
  [0, 0, 0.6],
  [0, 0, -0.6],
];

type Known = { reaches: LampReach[]; changes: Changes };

export class LampReach {
  readonly lamp: PlacedLamp;
  readonly seen: Float64Array;
  private readonly farthest: Float64Array;

  constructor(lamp: PlacedLamp, seen: Float64Array) {
    this.lamp = lamp;
    this.seen = seen;
    this.farthest = seen.map((_, part) => Math.max(...partsAround(part).map((beside) => seen[beside] ?? 0)));
  }

  static trace(lamp: PlacedLamp, tracer: HomeTracer, known: Known | null): LampReach {
    const before = known ? reachOf(lamp, known.reaches) : null;
    const seen = Float64Array.from({ length: PARTS }, (_, part) => {
      const toward = middleOf(part);
      const isUntouched = placesOnShade(lamp, toward).every((from) => known?.changes.isClear(from, toward) === true);
      return (isUntouched ? before?.seen[part] : null) ?? farthestSeen(lamp, toward, tracer);
    });
    return new LampReach(lamp, seen);
  }

  isLike({ seen }: LampReach): boolean {
    return this.seen.every((distance, part) => distance === seen[part]);
  }

  mayReach(at: Triple): boolean {
    const { at: middle, radius } = this.lamp;
    const away: Triple = [at[0] - middle[0], at[1] - middle[1], at[2] - middle[2]];
    const distance = Math.hypot(...away);
    return distance <= (this.farthest[partToward(away, distance)] ?? 0) + radius + LEEWAY;
  }
}

export function packReaches(reaches: LampReach[]): Float64Array<ArrayBuffer> {
  return new Float64Array(reaches.flatMap(({ seen }) => [...seen]));
}

export function unpackReaches(lamps: PlacedLamp[], seen: Float64Array): LampReach[] {
  return lamps.map((lamp, index) => new LampReach(lamp, seen.slice(index * PARTS, (index + 1) * PARTS)));
}

export function reachOf(lamp: PlacedLamp, reaches: LampReach[]): LampReach | null {
  return reaches.find((reach) => hasSameContent(reach.lamp, lamp)) ?? null;
}

function placesOnShade({ at, radius }: PlacedLamp, toward: Triple): Triple[] {
  return SPOTS_ACROSS.map((aside) => along(along(at, aside, radius), toward, radius));
}

function farthestSeen(lamp: PlacedLamp, toward: Triple, tracer: HomeTracer): number {
  const [x, y, z] = lamp.at;
  const distances = placesOnShade(lamp, toward).map((from) => {
    const hit = tracer.look(from, toward);
    return hit ? hit.place.distanceTo({ x, y, z }) : Infinity;
  });
  return Math.max(...distances);
}

function middleOf(part: number): Triple {
  const y = ((Math.floor(part / AROUND) + 0.5) / UPWARD) * 2 - 1;
  const turn = (((part % AROUND) + 0.5) / AROUND) * 2 * Math.PI;
  const across = Math.sqrt(1 - y * y);
  return [across * Math.cos(turn), y, across * Math.sin(turn)];
}

function partToward([x, y, z]: Triple, distance: number): number {
  const row = Math.min(UPWARD - 1, Math.floor((y / distance + 1) * 0.5 * UPWARD));
  const turn = Math.atan2(z, x) / (2 * Math.PI);
  return row * AROUND + Math.floor((turn - Math.floor(turn)) * AROUND);
}

function partsAround(part: number): number[] {
  const row = Math.floor(part / AROUND);
  const column = part % AROUND;
  return [row - 1, row, row + 1]
    .filter((beside) => beside >= 0 && beside < UPWARD)
    .flatMap((beside) => {
      const isPole = beside === 0 || beside === UPWARD - 1;
      const columns = isPole ? Array.from({ length: AROUND }, (_, index) => index) : [column - 1, column, column + 1];
      return columns.map((index) => beside * AROUND + ((index + AROUND) % AROUND));
    });
}
