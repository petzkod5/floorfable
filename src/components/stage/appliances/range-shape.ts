import type { BufferGeometry } from "three";

import { BACK_PANEL, burnerSpots } from "../../../lib/plan/furniture/burner-spots.ts";
import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { box } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { burnerLayers, RISE } from "./burners.ts";
import { displayPanel } from "./controls.ts";
import { ovensOf } from "./ovens.ts";
import { panel } from "./panel.ts";
import { rangeKnobs } from "./range-knobs.ts";
import { BLACK_ENAMEL, GAP, GLASS, REVEAL, SHADOW, surfacesOf } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

const DOOR = inches(1.75);
const KICK = { height: inches(3), depth: inches(2) };
const SLAB = 0.02;
const FRONT_EDGE = 0.024;
const STRIP = 0.09;
const VENT = 0.008;
const STRIP_DISPLAY = 0.05;
const BACK_DISPLAY_SHARE = 0.4;
const DISPLAY_PLATE = 0.004;

export function rangeLayers(range: ApplianceToBuild): ApplianceLayers {
  const { appliance, width, height, depth, finish, top = "gas" } = range;
  const hasBackPanel = appliance === "freestanding-range";
  const cooktop = hasBackPanel ? height - BACK_PANEL.height : height;
  const surface = cooktop - RISE[top];
  const under = surface - SLAB;
  const hasStrip = !hasBackPanel || top === "gas";
  const face = depth / 2;
  const doorsTo = hasStrip ? under - STRIP : under;
  const ovens = ovensOf({ width, from: KICK.height, to: doorsTo - VENT }, { face, thickness: DOOR, finish });
  const knobs = hasStrip
    ? rangeKnobs(range, { y: doorsTo + STRIP / 2, face, isAroundDisplay: !hasBackPanel })
    : rangeKnobs(range, {
        y: cooktop + BACK_PANEL.height / 2,
        face: BACK_PANEL.depth - DISPLAY_PLATE - depth / 2,
        isAroundDisplay: true,
      });
  return {
    body: [
      { ...surfacesOf(finish).side, parts: [boxBehindDoors(range, under)] },
      { ...SHADOW, parts: [kick(range), reveal(range, under)] },
      ...ovens.body,
      ...(hasStrip ? [strip(range, doorsTo)] : []),
      ...slab(range, under),
      ...burnerLayers(burnerSpots(range), top, cooktop),
      ...(hasBackPanel ? backPanel(range, surface) : []),
    ],
    grips: [...ovens.grips, ...knobs, ...(hasBackPanel ? [] : stripDisplay(range, doorsTo))],
  };
}

function strip({ width, depth, finish }: ApplianceToBuild, from: number): Layer {
  const half = (width - GAP) / 2;
  const rect = { left: -half, right: half, from, to: from + STRIP - GAP / 2 };
  return { ...surfacesOf(finish).front, grain: "x", parts: [panel(rect, { face: depth / 2, thickness: DOOR })] };
}

function stripDisplay({ width, depth }: ApplianceToBuild, from: number): Layer[] {
  return displayPanel([0, from + STRIP / 2, depth / 2 - 0.001], [width * BACK_PANEL.displayShare, STRIP_DISPLAY]);
}

function boxBehindDoors({ width, depth }: ApplianceToBuild, under: number): BufferGeometry {
  const deep = depth - DOOR - REVEAL;
  return box([width, under - KICK.height, deep], [0, KICK.height, (deep - depth) / 2]);
}

function kick({ width, depth }: ApplianceToBuild): BufferGeometry {
  const deep = depth - KICK.depth;
  return box([width, KICK.height, deep], [0, 0, (deep - depth) / 2]);
}

function reveal({ width, depth }: ApplianceToBuild, under: number): BufferGeometry {
  return box([width - GAP * 3, under - KICK.height, REVEAL], [0, KICK.height, depth / 2 - DOOR - REVEAL / 2]);
}

function slab({ width, depth, finish, top }: ApplianceToBuild, under: number): Layer[] {
  const { front } = surfacesOf(finish);
  const deep = depth - FRONT_EDGE;
  const half = width / 2;
  const edge = panel(
    { left: -half, right: half, from: under, to: under + SLAB },
    { face: depth / 2, thickness: FRONT_EDGE, round: 0.007 },
  );
  const plate = box([width, SLAB, deep], [0, under, -FRONT_EDGE / 2]);
  if (top === "coil") {
    return [{ ...front, grain: "x", parts: [edge, plate] }];
  }
  return [
    { ...front, grain: "x", parts: [edge] },
    { ...(top === "smooth" ? GLASS : BLACK_ENAMEL), parts: [plate] },
  ];
}

function backPanel({ width, height, depth, finish }: ApplianceToBuild, surface: number): Layer[] {
  const half = width / 2;
  const back = -depth / 2;
  const deep = BACK_PANEL.depth - DISPLAY_PLATE;
  const guard = panel(
    { left: -half, right: half, from: surface, to: height },
    { face: back + deep, thickness: deep, round: 0.012 },
  );
  const display: [number, number] = [width * BACK_PANEL.displayShare, BACK_PANEL.height * BACK_DISPLAY_SHARE];
  return [
    { ...surfacesOf(finish).front, grain: "x", parts: [guard] },
    ...displayPanel([0, height - BACK_PANEL.height / 2, back + deep], display),
  ];
}
