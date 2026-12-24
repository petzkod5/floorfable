import type { Spot } from "../plan/geometry.ts";
import type { Point } from "../plan/path.ts";
import type { Level } from "./level.ts";
import { roomAt } from "./room-at.ts";
import { heightAt, spotsAround } from "./stay-or-step-aside.ts";
import type { Grounds } from "./walk-house.ts";

const RING_WIDTH = 0.1;
const RINGS = 20;

export function placeNear(spot: Spot, level: Level, grounds: Grounds): Point | null {
  const { base } = level;
  const room = roomAt(level, spot, null);
  const isPlace = (at: Spot): boolean =>
    heightAt(grounds, at, base) === base && (room === null || roomAt(level, at, null) === room);
  const rings = Array.from({ length: RINGS }, (_, ring) => (ring + 1) * RING_WIDTH);
  const place = [spot, ...rings.flatMap((reach) => spotsAround(spot, reach))].find((at) => isPlace(at));
  return place ? { ...place, y: base } : null;
}
