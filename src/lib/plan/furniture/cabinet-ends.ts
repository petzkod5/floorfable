import { facing } from "../box.ts";
import type { Spot } from "../geometry.ts";
import { away } from "../path.ts";
import type { Size } from "./catalog.ts";

export type End = { across: number; out: number; turn: number };
export type Ends = { left: End; right: End };

const QUARTER_TURN = Math.PI / 2;

export function endsOfSize({ width, depth }: Pick<Size, "width" | "depth">, isInCorner: boolean): Ends {
  const [across, out] = [width / 2, depth / 2];
  const right = { across, out: -out, turn: 0 };
  return isInCorner
    ? { right, left: { across: -across, out, turn: QUARTER_TURN } }
    : { right, left: { across: -across, out: -out, turn: 0 } };
}

export function reachFrom(from: Spot, angle: number, { across, out }: Omit<End, "turn">): Spot {
  return away(away(from, alongAt(angle), across), facing(angle), out);
}

export function alongAt(angle: number): Spot {
  return { x: Math.cos(angle), z: -Math.sin(angle) };
}
