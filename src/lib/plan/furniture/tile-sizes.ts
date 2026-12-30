import { turnShown } from "./backsplashes.ts";
import type { Backsplash, BacksplashPattern } from "./backsplashes.ts";

export type TiledPattern = Exclude<BacksplashPattern, "slab">;
type TileSize = { width: number; height: number };

export const TILE_SIZES: Record<TiledPattern, TileSize> = {
  subway: { width: 0.1524, height: 0.0762 },
  stacked: { width: 0.1524, height: 0.0762 },
  square: { width: 0.1016, height: 0.1016 },
  herringbone: { width: 0.1524, height: 0.0762 },
  hexagon: { width: 0.1016, height: (0.1016 * 2) / Math.sqrt(3) },
};

const PATTERN_REPEATS = 0.6096;
const REPEATS_ON_EDGE = PATTERN_REPEATS * Math.SQRT2;
const UPRIGHT_HEXAGONS_REPEAT = TILE_SIZES.hexagon.width * Math.sqrt(3);

export function repeatAlongWall(look: Pick<Backsplash, "pattern" | "turned">): number {
  const turned = turnShown(look);
  if (look.pattern === "hexagon") {
    return turned === 90 ? UPRIGHT_HEXAGONS_REPEAT : PATTERN_REPEATS;
  }
  const isOnEdge = (turned === 45) !== (look.pattern === "herringbone");
  return isOnEdge ? REPEATS_ON_EDGE : PATTERN_REPEATS;
}
