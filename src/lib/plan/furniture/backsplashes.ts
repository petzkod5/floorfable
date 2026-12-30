export const BACKSPLASH_PATTERNS = ["subway", "stacked", "square", "herringbone", "hexagon", "slab"] as const;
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
  herringbone: "Herringbone",
  hexagon: "Hexagon",
  slab: "Slab",
};

const TURNS: Partial<Record<BacksplashPattern, readonly TileTurn[]>> = { square: [0, 45], hexagon: [0, 90] };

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
  return TURNS[pattern] ?? TILE_TURNS;
}

export function turnShown({ pattern, turned }: Pick<Backsplash, "pattern" | "turned">): TileTurn {
  return turnsOf(pattern).includes(turned) ? turned : 0;
}

export function describeColors(swatches: { name: string; color: string }[]): string {
  return swatches.map(({ name, color }) => `${name} (${color})`).join(", ");
}

export function hasGrout(pattern: BacksplashPattern): boolean {
  return pattern !== "slab";
}
