import type { Spot } from "../geometry.ts";
import { inches } from "./cabinets.ts";
import type { Cabinet, Hinge } from "./cabinets.ts";
import type { Size } from "./catalog.ts";

export const VANITY_FRONTS = ["doors", "drawers", "doors-and-drawers"] as const;
export const BASIN_SHAPES = ["oval", "rectangular"] as const;
export const TAP_FINISHES = ["chrome", "nickel", "brass", "black"] as const;

export type VanityFronts = (typeof VANITY_FRONTS)[number];
export type BasinShape = (typeof BASIN_SHAPES)[number];
export type TapFinish = (typeof TAP_FINISHES)[number];
export type Vanity = { fronts: VanityFronts; drawersOn: Hinge; basin: BasinShape; tap: TapFinish };
export type WantedVanity = { [Part in keyof Vanity]?: Vanity[Part] | undefined };
export type VanitySection = { holds: "doors" | "drawers" | "doors-over-drawer"; x: number; width: number };
type Footprint = Pick<Size, "width" | "depth">;

export const FIRST_VANITY: Vanity = { fronts: "doors-and-drawers", drawersOn: "right", basin: "oval", tap: "chrome" };

export const BASINS: Record<BasinShape, Footprint & { corner: Spot }> = {
  oval: { width: inches(17), depth: inches(14), corner: { x: inches(8.5), z: inches(7) } },
  rectangular: { width: inches(17.25), depth: inches(13), corner: { x: inches(2), z: inches(2) } },
};
export const TAP_BEHIND_BASIN = inches(9.25);

export const TAP_LOOKS: Record<TapFinish, { name: string; color: string }> = {
  chrome: { name: "Chrome", color: "#d3d6d8" },
  nickel: { name: "Brushed nickel", color: "#a9a297" },
  brass: { name: "Brass", color: "#b8945a" },
  black: { name: "Matte black", color: "#232325" },
};

const BASIN_BEHIND_FRONT = inches(9.5);
const TWO_BASINS_FROM = inches(54);
const TWO_SECTIONS_FROM = inches(42);
const DRAWER_STACKS = [
  { from: inches(33), width: inches(15) },
  { from: inches(42), width: inches(18) },
  { from: inches(54), width: inches(12) },
  { from: inches(66), width: inches(18) },
];

export function vanityOf(wanted: WantedVanity = {}): Vanity {
  const { fronts, drawersOn, basin, tap } = wanted;
  return {
    fronts: fronts ?? FIRST_VANITY.fronts,
    drawersOn: drawersOn ?? FIRST_VANITY.drawersOn,
    basin: basin ?? FIRST_VANITY.basin,
    tap: tap ?? FIRST_VANITY.tap,
  };
}

export function isDoubleVanity({ type, size }: Pick<Cabinet, "type" | "size">): boolean {
  return type === "vanity" && hasTwoBasins(size.width);
}

export function canChooseDrawerSide({ size: { width }, vanity }: Pick<Cabinet, "size" | "vanity">): boolean {
  return vanity?.fronts === "doors-and-drawers" && drawerStackIn(width) > 0 && !hasTwoBasins(width);
}

export function sectionsOf(width: number, { fronts, drawersOn }: Vanity): VanitySection[] {
  if (fronts !== "doors-and-drawers") {
    const count = width < TWO_SECTIONS_FROM ? 1 : 2;
    return sideBySide(Array.from({ length: count }, () => ({ holds: fronts, width: width / count })));
  }
  const stack = { holds: "drawers", width: drawerStackIn(width) } as const;
  if (stack.width === 0) {
    return [{ holds: "doors-over-drawer", x: 0, width }];
  }
  if (hasTwoBasins(width)) {
    const doors = { holds: "doors", width: (width - stack.width) / 2 } as const;
    return sideBySide([doors, stack, doors]);
  }
  const doors = { holds: "doors", width: width - stack.width } as const;
  return sideBySide(drawersOn === "left" ? [stack, doors] : [doors, stack]);
}

export function basinSpots({ width, depth }: Footprint, vanity: Vanity): Spot[] {
  const z = depth / 2 - BASIN_BEHIND_FRONT;
  return basinsAcross(width, vanity).map((x) => ({ x, z }));
}

function basinsAcross(width: number, vanity: Vanity): number[] {
  if (vanity.fronts === "doors-and-drawers") {
    return sectionsOf(width, vanity)
      .filter(({ holds }) => holds !== "drawers")
      .map(({ x }) => x);
  }
  return hasTwoBasins(width) ? [-width / 4, width / 4] : [0];
}

function hasTwoBasins(width: number): boolean {
  return width >= TWO_BASINS_FROM;
}

function drawerStackIn(width: number): number {
  return DRAWER_STACKS.findLast(({ from }) => width >= from)?.width ?? 0;
}

function sideBySide(sections: Omit<VanitySection, "x">[]): VanitySection[] {
  let left = -sections.reduce((sum, { width }) => sum + width, 0) / 2;
  return sections.map((section) => {
    const x = left + section.width / 2;
    left += section.width;
    return { ...section, x };
  });
}
