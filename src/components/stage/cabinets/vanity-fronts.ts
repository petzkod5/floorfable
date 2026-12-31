import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { sectionsOf } from "../../../lib/plan/furniture/vanities.ts";
import type { Vanity, VanitySection } from "../../../lib/plan/furniture/vanities.ts";
import { doors, drawer, drawerStack, toeKickOf } from "./fronts.ts";
import type { Front } from "./fronts.ts";
import type { Cabinet } from "./surfaces.ts";

const DRAWER_UNDER_DOORS = inches(7.5);

export function vanityFronts({ type, size: { width, height } }: Cabinet, vanity: Vanity): Front[] {
  const row = { from: toeKickOf(type).height, to: height };
  return sectionsOf(width, vanity).flatMap((section) => frontsIn(section, row));
}

function frontsIn(section: VanitySection, { from, to }: { from: number; to: number }): Front[] {
  if (section.holds === "drawers") {
    return drawerStack(section, { from, to });
  }
  const hinge = section.x < 0 ? "left" : "right";
  if (section.holds === "doors") {
    return doors(section, { from, to }, { hinge, handleAt: "top" });
  }
  const between = from + DRAWER_UNDER_DOORS;
  return [drawer(section, { from, to: between }), ...doors(section, { from: between, to }, { hinge, handleAt: "top" })];
}
