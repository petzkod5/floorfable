import { along } from "./chart.ts";
import type { PlacedLamp, Triple } from "./chart.ts";
import type { HomeTracer } from "./home-tracer.ts";

const AROUND = 40;
const UPWARD = 20;
const LEEWAY = 1;
const SPOTS_ACROSS: Triple[] = [
  [0, 0, 0],
  [0.6, 0, 0],
  [-0.6, 0, 0],
  [0, 0, 0.6],
  [0, 0, -0.6],
];

export class LampReach {
  readonly lamp: PlacedLamp;
  private readonly farthest: number[];

  constructor(lamp: PlacedLamp, tracer: HomeTracer) {
    this.lamp = lamp;
    const seen = Array.from({ length: AROUND * UPWARD }, (_, part) => farthestSeen(lamp, middleOf(part), tracer));
    this.farthest = seen.map((_, part) => Math.max(...partsAround(part).map((beside) => seen[beside] ?? 0)));
  }

  mayReach(at: Triple): boolean {
    const { at: middle, radius } = this.lamp;
    const away: Triple = [at[0] - middle[0], at[1] - middle[1], at[2] - middle[2]];
    const distance = Math.hypot(...away);
    return distance <= (this.farthest[partToward(away, distance)] ?? 0) + radius + LEEWAY;
  }
}

function farthestSeen({ at, radius }: PlacedLamp, toward: Triple, tracer: HomeTracer): number {
  const distances = SPOTS_ACROSS.map((aside) => {
    const from = along(along(at, aside, radius), toward, radius);
    const hit = tracer.look(from, toward);
    return hit ? hit.place.distanceTo({ x: at[0], y: at[1], z: at[2] }) : Infinity;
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
