import { floorToArrange } from "../lib/house/floor-to-arrange.ts";
import { buildHouse } from "../lib/house/house.ts";
import type { FloorToArrange } from "../lib/plan/furniture/arrange.ts";
import { around, rect } from "./homes.ts";
import { drawHome } from "./turned-homes.ts";

export function kitchenToArrange(size: [number, number], degrees = 0): FloorToArrange {
  const corners = rect(0, 0, ...size);
  const plan = drawHome(
    { walls: around(corners), windows: [[2.6, 0, 3.4, 0]], rooms: [["Kitchen", "kitchen", ...corners]] },
    degrees,
  );
  const home = buildHouse([{ name: "Main floor", storey: 0, plan, arrangement: { version: 1, pieces: [] } }]);
  return floorToArrange(home, home.ground);
}
