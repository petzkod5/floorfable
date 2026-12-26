import type { BufferGeometry } from "three";

import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";
import { planCabinet } from "./cabinet-plan.ts";
import type { CabinetPlan, Front } from "./cabinet-plan.ts";
import { backPanel, baysIn, carcass, shelvesIn, splitInto } from "./carcass.ts";
import type { Bay, Carcass } from "./carcass.ts";
import { BLACK, colorOf, WOOD, shade } from "./general-colors.ts";
import { box, leg } from "./part-shapes.ts";
import { atCorners } from "./product-model.ts";
import type { Layer, ProductModel } from "./product-model.ts";

type Face = { bottom: number; top: number; z: number };
type Panel = { x: number; y: number; width: number; height: number };

const GAP = 0.005;
const PANEL = 0.018;
const HANDLE = 0.016;
const LID = 0.02;
const BETWEEN_SHELVES = 0.32;
const TALLEST_ON_LEGS = 1.3;

export function generalCabinet(product: ShownProduct): ProductModel {
  const { width, depth, height, title } = product;
  const color = colorOf(product, WOOD);
  const isOnLegs = height < TALLEST_ON_LEGS && !/\bplinth\b/iu.test(title);
  const bottom = Math.min(isOnLegs ? 0.15 : 0.06, height * 0.2);
  const plan = planCabinet(product, height - bottom);
  const frame = {
    width,
    depth: depth - PANEL - HANDLE,
    bottom,
    top: height - LID,
    columns: plan.fronts.length,
  };
  return {
    layers: () => [
      {
        color: shade(color, 0.75),
        finish: "wood",
        parts: [...bodyOf(frame, plan), ...baseOf(product, bottom, isOnLegs)],
      },
      { color: shade(color, 0.55), finish: "wood", parts: [setBack(backPanel(frame))] },
      ...outsideOf(product, { frame, plan, color }),
    ],
  };
}

function bodyOf(frame: Carcass, { fronts }: CabinetPlan): BufferGeometry[] {
  const open = baysIn(frame).filter((_, column) => fronts[column] === "open");
  const rows = splitInto(frame.top - frame.bottom, BETWEEN_SHELVES);
  return [...carcass(frame), ...shelvesIn(frame, open, rows)].map((part) => setBack(part));
}

function setBack(part: BufferGeometry): BufferGeometry {
  return part.translate(0, 0, -(PANEL + HANDLE) / 2);
}

function baseOf({ width, depth }: ShownProduct, height: number, isOnLegs: boolean): BufferGeometry[] {
  if (!isOnLegs) {
    return [box([width - 0.03, height, depth - 0.08], [0, 0, -0.03])];
  }
  const corner: [number, number] = [Math.max(width / 2 - 0.05, width / 4), Math.max(depth / 2 - 0.06, depth / 4)];
  return atCorners(corner, (x, z) => leg([0.02, 0.013, height], [x, z]));
}

function outsideOf(
  { width, depth, height }: ShownProduct,
  { frame, plan, color }: { frame: Carcass; plan: CabinetPlan; color: string },
): Layer[] {
  const face = { bottom: frame.bottom, top: frame.top, z: depth / 2 - HANDLE - PANEL / 2 };
  const columns = baysIn(frame).map((bay, column) => ({
    front: plan.fronts[column] ?? "open",
    panels: panelsOn(bay, face, plan.fronts[column] === "drawers" ? plan.rows : 1),
    handleSide: column % 2 === 0 ? 1 : -1,
  }));
  const closed = columns.filter(({ front }) => front !== "open");
  const lid = box([width, LID, depth], [0, height - LID, 0]);
  const panels = closed.flatMap((column) =>
    column.panels.map((panel) => box([panel.width, panel.height, PANEL], [panel.x, panel.y, face.z])),
  );
  const handles = closed.flatMap(({ front, handleSide, ...column }) =>
    column.panels.map((panel) => handleOn(panel, { front, side: handleSide, z: (depth - HANDLE) / 2 })),
  );
  return [
    { color, finish: "wood", parts: [lid, ...panels] },
    ...(handles.length > 0 ? [{ color: BLACK, finish: "painted" as const, parts: handles }] : []),
  ];
}

function panelsOn({ x, width }: Bay, { bottom, top }: Face, rows: number): Panel[] {
  const each = (top - bottom) / rows;
  const gap = Math.min(GAP, each / 8);
  return Array.from({ length: rows }, (_, row) => ({
    x,
    y: bottom + row * each + gap / 2,
    width: width - GAP,
    height: each - gap,
  }));
}

function handleOn(panel: Panel, { front, side, z }: { front: Front; side: number; z: number }): BufferGeometry {
  const { x, y, width, height } = panel;
  if (front === "doors") {
    const long = Math.min(0.16, height * 0.4);
    return box([0.012, long, HANDLE], [x + side * (width / 2 - 0.035), y + height * 0.55, z]);
  }
  return box([Math.min(0.16, width * 0.4), Math.min(0.012, height / 4), HANDLE], [x, y + height * 0.62, z]);
}
