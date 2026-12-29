import { itemAt } from "../item-at.ts";
import { inFrame } from "../plan/geometry.ts";
import type { Spot } from "../plan/geometry.ts";
import { away } from "../plan/path.ts";
import { directionFrom, turnIn } from "./ramps.ts";
import type { Leg } from "./ramps.ts";

type LandingEdge = { turn: number; at: Spot; along: Spot };

const SAME_WAY = 0.98;
const SAME_LANE = 0.3;
const FARTHEST = 0.2;

export function lineUpLandings(legs: Leg[], below: Leg[]): Leg[] {
  const edges = below.map((leg) => landingEdge(leg)).filter((edge) => edge !== null);
  return legs.map((leg) => {
    const own = landingEdge(leg);
    const by = own && edges.map((edge) => aheadOf(own, edge)).find((ahead) => ahead !== null);
    return own && typeof by === "number" ? { ...leg, path: moveTurn(leg.path, own, by) } : leg;
  });
}

function landingEdge(leg: Leg): LandingEdge | null {
  const turn = turnIn(leg);
  if (turn === null) {
    return null;
  }
  const along = directionFrom(itemAt(leg.path, turn - 1), itemAt(leg.path, turn));
  return { turn, at: away(itemAt(leg.path, turn), along, -leg.width / 2), along };
}

function aheadOf({ at, along }: LandingEdge, other: LandingEdge): number | null {
  const { x: ahead, z: aside } = inFrame(other.at, at, along);
  const isSameWay = along.x * other.along.x + along.z * other.along.z > SAME_WAY;
  return isSameWay && Math.abs(aside) < SAME_LANE && Math.abs(ahead) < FARTHEST ? ahead : null;
}

function moveTurn(path: Spot[], { turn, along }: LandingEdge, by: number): Spot[] {
  return path.map((spot, index) => (index === turn || index === turn + 1 ? away(spot, along, by) : spot));
}
