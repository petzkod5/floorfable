import { inches, inMeters, sizeInInches } from "./cabinets.ts";
import type { Hinge } from "./cabinets.ts";
import type { Size } from "./catalog.ts";
import { acrossFromEntrance, BENCH_KINDS, benchesFor, withBenchThatFits } from "./shower-benches.ts";
import type { BenchKind, ShowerBench } from "./shower-benches.ts";
import { isTubEntrance, sizeOnSale, TUB_ENTRANCES, TUB_GLASS_NAMES, TUB_LENGTHS } from "./tubs.ts";
import type { TubEntrance } from "./tubs.ts";

export const SHOWER_ENTRANCES = ["sliding", "hinged", "open"] as const;
export const SHOWER_FRAMES = ["chrome", "black", "brass"] as const;

export type ShowerEntrance = (typeof SHOWER_ENTRANCES)[number];
export type Entrance = ShowerEntrance | TubEntrance;
export type ShowerFrame = (typeof SHOWER_FRAMES)[number];
export type ShowerStyle = {
  entrance: Entrance;
  fixedSide: Hinge;
  frame: ShowerFrame;
  tile: string;
  bench?: ShowerBench | undefined;
};
export type Shower = ShowerStyle & { size: Size };
export type ShowerLook = { [Part in Exclude<keyof ShowerStyle, "bench">]?: ShowerStyle[Part] | undefined } & {
  bench?: ShowerBench | null | undefined;
};

const INCHES = { width: [32, 36, 42, 48, 54, 60, 72], height: [78], depth: [32, 36, 42] };
const NARROWEST: Record<ShowerEntrance, number> = { sliding: 48, hinged: 32, open: 48 };
const ROUNDING = 0.001;
const AS_TUB: Record<ShowerEntrance, TubEntrance> = {
  sliding: "tub-sliding",
  hinged: "tub-screen",
  open: "tub-screen",
};
const AS_SHOWER: Record<TubEntrance, ShowerEntrance> = {
  tub: "open",
  "tub-screen": "open",
  "tub-sliding": "sliding",
};

export const ENTRANCE_NAMES: Record<Entrance, string> = {
  sliding: "Sliding",
  hinged: "Hinged",
  open: "Open",
  ...TUB_GLASS_NAMES,
};

export const FRAME_LOOKS: Record<ShowerFrame, { name: string; color: string }> = {
  chrome: { name: "Chrome", color: "#c6c9cc" },
  black: { name: "Black", color: "#1f1f21" },
  brass: { name: "Brass", color: "#b5924f" },
};

export const TILE_COLORS = [
  { name: "White", color: "#eeede8" },
  { name: "Cream", color: "#ddd2bd" },
  { name: "Gray", color: "#a9aaa7" },
  { name: "Charcoal", color: "#4a4c4e" },
  { name: "Sage", color: "#94a08a" },
  { name: "Blue", color: "#7d95a6" },
  { name: "Navy", color: "#2f3e55" },
  { name: "Terracotta", color: "#b5785b" },
];

export const FIRST_SHOWER: Shower = {
  size: sizeInInches(60, 78, 36),
  entrance: "sliding",
  fixedSide: "left",
  frame: "chrome",
  tile: "#eeede8",
};

export const SHOWER_LENGTHS: Record<keyof Size, number[]> = {
  width: inMeters(INCHES.width),
  height: inMeters(INCHES.height),
  depth: inMeters(INCHES.depth),
};

export function entrancesFor(width: number): ShowerEntrance[] {
  return SHOWER_ENTRANCES.filter((entrance) => width > inches(NARROWEST[entrance]) - ROUNDING || entrance === "hinged");
}

export function entrancesOf({ size, entrance }: Pick<Shower, "size" | "entrance">): readonly Entrance[] {
  return isTubEntrance(entrance) ? TUB_ENTRANCES : entrancesFor(size.width);
}

export function lengthsOf({ entrance }: Pick<Shower, "entrance">): Record<keyof Size, number[]> {
  return isTubEntrance(entrance) ? TUB_LENGTHS : SHOWER_LENGTHS;
}

export function withPartsThatFit<Fitted extends Shower>(shower: Fitted): Fitted {
  return withBenchThatFits(withEntranceThatFits(shower));
}

function withEntranceThatFits<Fitted extends Pick<Shower, "size" | "entrance">>(shower: Fitted): Fitted {
  return entrancesOf(shower).includes(shower.entrance) ? shower : { ...shower, entrance: "hinged" };
}

export function asOnSale<Fitted extends Shower>(shower: Fitted): Fitted {
  return withPartsThatFit({ ...shower, size: sizeOnSale(lengthsOf(shower), shower.size) });
}

export function asTub(shower: Shower): Shower {
  const { entrance } = shower;
  return isTubEntrance(entrance) ? shower : asOnSale({ ...shower, entrance: AS_TUB[entrance] });
}

export function asShower(shower: Shower): Shower {
  const { entrance } = shower;
  return isTubEntrance(entrance) ? asOnSale({ ...shower, entrance: AS_SHOWER[entrance] }) : shower;
}

export function nameOfShower(shower: Shower): string {
  if (isTubEntrance(shower.entrance)) {
    return "bathtub with a shower head";
  }
  return withBenchThatFits(shower).bench ? "glass shower with a bench" : "glass shower";
}

export function describeShowersOnSale(): string {
  const { width, height, depth } = INCHES;
  return `width ${width.join(", ")}, height ${height.join(", ")}, depth ${depth.join(", ")}. A sliding door or an open entrance needs a width of ${NARROWEST.sliding} or more`;
}

export function describeBenches(): string {
  const [end, corner] = BENCH_KINDS.map((kind) => sizesWith(kind));
  return `One along an end fits in showers of these widths and depths, in inches: ${end}. One in a corner fits in these: ${corner}.`;
}

function sizesWith(kind: BenchKind): string {
  const sizes = INCHES.width.flatMap((width) => INCHES.depth.map((depth) => ({ width, depth })));
  const fitting = sizes.filter(({ width, depth }) => benchesFor(sizeInInches(width, 0, depth)).includes(kind));
  return fitting.map(({ width, depth }) => `${width} by ${depth}`).join(", ");
}

export function restyledShower<Styled extends Shower>(shower: Styled, look: ShowerLook): Styled {
  const { fixedSide = shower.fixedSide, frame = shower.frame, tile = shower.tile } = look;
  const entrance = entrancesOf(shower).find((one) => one === look.entrance) ?? shower.entrance;
  const bench = benchAfter(shower, { ...look, entrance });
  return withPartsThatFit({ ...shower, entrance, fixedSide, frame, tile, bench });
}

function benchAfter({ bench, entrance: before }: Shower, look: ShowerLook): ShowerBench | undefined {
  const { entrance = before, fixedSide } = look;
  if (look.bench !== undefined) {
    return look.bench ?? undefined;
  }
  return bench?.kind === "end" && fixedSide ? { ...bench, side: acrossFromEntrance(entrance, fixedSide) } : bench;
}
