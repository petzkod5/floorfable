import type { Spot } from "../geometry.ts";
import { inches } from "./cabinets.ts";
import type { Hinge } from "./cabinets.ts";
import type { Size } from "./catalog.ts";
import { isTubEntrance } from "./tubs.ts";

export const BENCH_KINDS = ["end", "corner"] as const;

export type BenchKind = (typeof BENCH_KINDS)[number];
export type ShowerBench = { kind: BenchKind; side: Hinge };
type Floor = Pick<Size, "width" | "depth">;
type Benched = { size: Size; entrance: string; fixedSide: Hinge; bench?: ShowerBench | undefined };
type Stretch = { fromSide: number; from: number; to: number };

const INCHES = { height: 18, end: 16, corner: 24, room: 30 };
const TAKEN_BY_TILES_AND_GLASS = { side: 0.75, back: 0.75, front: 2 };
const ROUNDING = 0.001;

export const BENCH_HEIGHT = inches(INCHES.height);
export const ROOM_TO_STAND = inches(INCHES.room);
export const BENCH_NAMES: Record<BenchKind, string> = { end: "One end", corner: "Corner" };

export function benchesFor(size: Floor): BenchKind[] {
  return BENCH_KINDS.filter((kind) => leavesRoom(kind, size));
}

function leavesRoom(kind: BenchKind, { width, depth }: Floor): boolean {
  const { side, back, front } = TAKEN_BY_TILES_AND_GLASS;
  const spare = {
    width: width - inches(side) - ROOM_TO_STAND + ROUNDING,
    depth: depth - inches(front) - ROOM_TO_STAND + ROUNDING,
  };
  if (spare.width < inches(side) || spare.depth < inches(back)) {
    return false;
  }
  return (kind === "end" ? spare.width : spare.width + spare.depth) >= inches(INCHES[kind]);
}

export function withBenchThatFits<Fitted extends Benched>(shower: Fitted): Fitted {
  const { bench, size, entrance } = shower;
  if (!bench) {
    return shower;
  }
  if (isTubEntrance(entrance) || !benchesFor(size).includes(bench.kind)) {
    return { ...shower, bench: undefined };
  }
  return bench.kind === "end" ? { ...shower, fixedSide: acrossFromEntrance(entrance, bench.side) } : shower;
}

export function acrossFromEntrance(entrance: string, side: Hinge): Hinge {
  return entrance === "hinged" ? otherSide(side) : side;
}

function otherSide(side: Hinge): Hinge {
  return side === "left" ? "right" : "left";
}

export function benchReach({ kind }: ShowerBench, fromBack: number): number {
  return kind === "end" ? inches(INCHES.end) : inches(INCHES.corner) - fromBack;
}

export function benchLength({ kind }: ShowerBench, { depth }: Floor): number {
  return kind === "end" ? depth : inches(INCHES.corner);
}

export function benchPart({ width, depth }: Floor, bench: ShowerBench, { fromSide, from, to }: Stretch): Spot[] {
  const corners = [
    [fromSide, to],
    [benchReach(bench, to), to],
    [benchReach(bench, from), from],
    [fromSide, from],
  ] as const;
  const isLeft = bench.side === "left";
  const spots = corners.map(([across, down]) => ({
    x: isLeft ? across - width / 2 : width / 2 - across,
    z: down - depth / 2,
  }));
  return isLeft ? spots : spots.toReversed();
}

export function benchOutline(size: Floor, bench: ShowerBench): Spot[] {
  return benchPart(size, bench, { fromSide: 0, from: 0, to: benchLength(bench, size) });
}
