import { boundsOf } from "../../../lib/plan/geometry.ts";
import type { Plan, Room } from "../../../lib/plan/model.ts";
import type { Inset, Shot } from "../../stage/framing.ts";
import type { Direction } from "../../stage/seen-from.ts";

export const STRAIGHT_DOWN: Direction = [0, 1, 0.002];
export const EVEN_INSET: Inset = { left: 0, right: 0, top: 0, bottom: 0 };

export function shotOfHome({ width, depth }: Plan, from: Direction, lens: number, inset: Inset): Shot {
  const area = { left: -width / 2, right: width / 2, top: -depth / 2, bottom: depth / 2 };
  return { from, area, lens, inset, closeness: 0.76 };
}

export function shotOfRoom({ corners }: Room, from: Direction, lens: number, inset: Inset): Shot {
  return { from, area: boundsOf(corners), lens, inset, closeness: 0.64 };
}
