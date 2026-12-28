import { hasOneDoor, inches } from "../../../lib/plan/furniture/cabinets.ts";
import type { Cabinet, Hinge } from "../../../lib/plan/furniture/cabinets.ts";

type Opening = { kind: "drawer" } | { kind: "door"; hinge: Hinge; handleAt: "top" | "bottom" };
export type Front = { x: number; bottom: number; width: number; height: number; opening: Opening };
type Row = { from: number; to: number };

export const TOE_KICK = { height: inches(4.5), depth: inches(3) };
const TOP_DRAWER = inches(6);
const UPPER_DOORS_FROM = inches(54);
const GAP = 0.003;

export function frontsOf({ type, size, hinge }: Omit<Cabinet, "style">): Front[] {
  const { width, height } = size;
  const bottom = TOE_KICK.height;
  const underDrawer = height - TOP_DRAWER;
  if (type === "drawer-base") {
    const middle = (bottom + underDrawer) / 2;
    return [
      drawer(width, { from: underDrawer, to: height }),
      drawer(width, { from: middle, to: underDrawer }),
      drawer(width, { from: bottom, to: middle }),
    ];
  }
  if (type === "tall") {
    return [
      ...doors(width, { from: bottom, to: UPPER_DOORS_FROM }, { hinge, handleAt: "top" }),
      ...doors(width, { from: UPPER_DOORS_FROM, to: height }, { hinge, handleAt: "bottom" }),
    ];
  }
  return [
    drawer(width, { from: underDrawer, to: height }),
    ...doors(width, { from: bottom, to: underDrawer }, { hinge, handleAt: "top" }),
  ];
}

function drawer(width: number, row: Row): Front {
  return front({ x: 0, width }, row, { kind: "drawer" });
}

function doors(width: number, row: Row, { hinge, handleAt }: { hinge: Hinge; handleAt: "top" | "bottom" }): Front[] {
  if (hasOneDoor({ width })) {
    return [front({ x: 0, width }, row, { kind: "door", hinge, handleAt })];
  }
  return [
    front({ x: -width / 4, width: width / 2 }, row, { kind: "door", hinge: "left", handleAt }),
    front({ x: width / 4, width: width / 2 }, row, { kind: "door", hinge: "right", handleAt }),
  ];
}

function front({ x, width }: { x: number; width: number }, { from, to }: Row, opening: Opening): Front {
  return { x, bottom: from + GAP / 2, width: width - GAP, height: to - from - GAP, opening };
}
