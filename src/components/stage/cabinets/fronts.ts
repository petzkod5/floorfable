import { itemAt } from "../../../lib/item-at.ts";
import { ovenRows } from "../../../lib/plan/furniture/built-ins.ts";
import type { OvenChoice } from "../../../lib/plan/furniture/built-ins.ts";
import { hangs, hasOneDoor, inches } from "../../../lib/plan/furniture/cabinets.ts";
import type { Cabinet, CabinetType, Hinge } from "../../../lib/plan/furniture/cabinets.ts";

type Opening = { kind: "drawer" } | { kind: "door"; hinge: Hinge; handleAt: "top" | "bottom" };
export type Front = { x: number; bottom: number; width: number; height: number; opening: Opening };
type Stretch = { x: number; width: number };
type Row = { from: number; to: number };

const TOE_KICK = { height: inches(4.5), depth: inches(3) };
const TOP_DRAWER = inches(6);
const UPPER_DOORS_FROM = inches(54);
const TWO_DRAWERS_FROM = inches(20);
const GAP = 0.003;

export function toeKickOf(type: CabinetType): { height: number; depth: number } {
  return hangs(type) ? { height: 0, depth: 0 } : TOE_KICK;
}

export function frontsOf({ type, size, hinge, ovens }: Pick<Cabinet, "type" | "size" | "hinge" | "ovens">): Front[] {
  const { width, height } = size;
  const bottom = toeKickOf(type).height;
  const underDrawer = height - TOP_DRAWER;
  const whole = { x: 0, width };
  if (type === "drawer-base") {
    return drawerStack(whole, { from: bottom, to: height });
  }
  if (ovens) {
    return aroundOvens(size, ovens);
  }
  if (type === "wall") {
    return doors(whole, { from: 0, to: height }, { hinge, handleAt: "bottom" });
  }
  if (type === "tall") {
    return [
      ...doors(whole, { from: bottom, to: UPPER_DOORS_FROM }, { hinge, handleAt: "top" }),
      ...doors(whole, { from: UPPER_DOORS_FROM, to: height }, { hinge, handleAt: "bottom" }),
    ];
  }
  return [
    drawer(whole, { from: underDrawer, to: height }),
    ...doors(whole, { from: bottom, to: underDrawer }, { hinge, handleAt: "top" }),
  ];
}

function aroundOvens({ width, height }: Cabinet["size"], ovens: OvenChoice): Front[] {
  const whole = { x: 0, width };
  const rows = ovenRows(ovens);
  const under = itemAt(rows, 0).from - TOE_KICK.height;
  const count = under < TWO_DRAWERS_FROM ? 1 : 2;
  const drawers = Array.from({ length: count }, (_, index) => {
    const from = TOE_KICK.height + (under * index) / count;
    return drawer(whole, { from, to: from + under / count });
  });
  const above = { from: itemAt(rows, -1).to, to: height };
  return [...drawers, ...doors(whole, above, { hinge: "left", handleAt: "bottom" })];
}

export function drawerStack(stretch: Stretch, { from, to }: Row): Front[] {
  const underTop = to - TOP_DRAWER;
  const middle = (from + underTop) / 2;
  return [
    drawer(stretch, { from: underTop, to }),
    drawer(stretch, { from: middle, to: underTop }),
    drawer(stretch, { from, to: middle }),
  ];
}

export function drawer(stretch: Stretch, row: Row): Front {
  return front(stretch, row, { kind: "drawer" });
}

export function doors(
  { x, width }: Stretch,
  row: Row,
  { hinge, handleAt }: { hinge: Hinge; handleAt: "top" | "bottom" },
): Front[] {
  if (hasOneDoor({ width })) {
    return [front({ x, width }, row, { kind: "door", hinge, handleAt })];
  }
  return [
    front({ x: x - width / 4, width: width / 2 }, row, { kind: "door", hinge: "left", handleAt }),
    front({ x: x + width / 4, width: width / 2 }, row, { kind: "door", hinge: "right", handleAt }),
  ];
}

export function cornerDoor(
  stretch: Stretch,
  row: Row,
  { hinge, handleAt }: { hinge: Hinge; handleAt: "top" | "bottom" },
): Front {
  return front(stretch, row, { kind: "door", hinge, handleAt });
}

function front({ x, width }: Stretch, { from, to }: Row, opening: Opening): Front {
  return { x, bottom: from + GAP / 2, width: width - GAP, height: to - from - GAP, opening };
}
