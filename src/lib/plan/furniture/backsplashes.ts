export const BACKSPLASH_PATTERNS = ["subway", "stacked", "square", "slab"] as const;
export const BACKSPLASH_HEIGHTS = ["low", "standard", "ceiling"] as const;
export const TILE_TURNS = [0, 45, 90] as const;

export type BacksplashPattern = (typeof BACKSPLASH_PATTERNS)[number];
export type BacksplashHeight = (typeof BACKSPLASH_HEIGHTS)[number];
export type TileTurn = (typeof TILE_TURNS)[number];
export type Backsplash = {
  pattern: BacksplashPattern;
  color: string;
  grout: string | null;
  height: BacksplashHeight;
  turned: TileTurn;
};

export const PATTERN_NAMES: Record<BacksplashPattern, string> = {
  subway: "Subway",
  stacked: "Stacked",
  square: "Square",
  slab: "Slab",
};

export const GROUT_COLORS = [
  { name: "White", color: "#eeede8" },
  { name: "Gray", color: "#a9aaa7" },
  { name: "Charcoal", color: "#4a4c4e" },
];

export const FIRST_BACKSPLASH: Backsplash = {
  pattern: "subway",
  color: "#eeede8",
  grout: null,
  height: "standard",
  turned: 0,
};

export const REACH_OVER_COUNTERTOP: Record<BacksplashHeight, number> = {
  low: 0.1016,
  standard: 0.4572,
  ceiling: Infinity,
};

export function firstBacksplashOn(isVanity: boolean): Backsplash {
  return isVanity ? { ...FIRST_BACKSPLASH, height: "low" } : FIRST_BACKSPLASH;
}

export function turnsOf(pattern: BacksplashPattern): readonly TileTurn[] {
  return pattern === "square" ? [0, 45] : TILE_TURNS;
}

export function hasGrout(pattern: BacksplashPattern): boolean {
  return pattern !== "slab";
}
