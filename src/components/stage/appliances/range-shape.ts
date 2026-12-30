import type { BufferGeometry } from "three";

import { BACK_PANEL, burnerSpots } from "../../../lib/plan/furniture/burner-spots.ts";
import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { box } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import type { Layer } from "../products/product-model.ts";
import { burnerLayers, RISE } from "./burners.ts";
import { ovensOf } from "./ovens.ts";
import { rangeKnobs } from "./range-knobs.ts";
import { CAST_IRON, GAP, GLASS, REVEAL, SHADOW, surfacesOf } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

const DOOR = inches(1.75);
const KICK = { height: inches(3), depth: inches(2) };
const SLAB = 0.02;
const STRIP = 0.09;

export function rangeLayers(range: ApplianceToBuild): ApplianceLayers {
  const { appliance, width, height, depth, finish, top = "gas" } = range;
  const { front, side, handle } = surfacesOf(finish);
  const hasBackPanel = appliance === "freestanding-range";
  const cooktop = hasBackPanel ? height - BACK_PANEL.height : height;
  const surface = cooktop - RISE[top];
  const under = surface - SLAB;
  const hasStrip = !hasBackPanel || top === "gas";
  const face = depth / 2;
  const doorsTo = hasStrip ? under - STRIP : under;
  const ovens = ovensOf({ width, from: KICK.height, to: doorsTo }, { face, thickness: DOOR });
  const strip = box([width - GAP, STRIP - GAP, DOOR], [0, doorsTo + GAP / 2, face - DOOR / 2]);
  const knobs = hasStrip
    ? rangeKnobs(range, { y: doorsTo + STRIP / 2, face, isAroundDisplay: false })
    : rangeKnobs(range, {
        y: cooktop + BACK_PANEL.height / 2,
        face: BACK_PANEL.depth - depth / 2,
        isAroundDisplay: true,
      });
  return {
    body: [
      { ...side, parts: [boxBehindDoors(range, under)] },
      { ...SHADOW, parts: [kick(range), reveal(range, under)] },
      { ...front, grain: "x", parts: [...ovens.fronts, ...(hasStrip ? [strip] : [])] },
      { ...GLASS, parts: ovens.windows },
      { ...slabSurface(range), parts: [box([width, SLAB, depth], [0, under, 0])] },
      ...burnerLayers(burnerSpots(range), top, cooktop),
      ...(hasBackPanel ? backPanel(range, surface) : []),
    ],
    grips: [{ ...handle, parts: [...ovens.handles, ...knobs] }],
  };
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
  return box([width - GAP, under - KICK.height, REVEAL], [0, KICK.height, depth / 2 - DOOR - REVEAL / 2]);
}

function slabSurface({ finish, top }: ApplianceToBuild): Pick<Layer, "color" | "finish"> {
  if (top === "smooth") {
    return GLASS;
  }
  return top === "coil" ? surfacesOf(finish).front : CAST_IRON;
}

function backPanel({ width, height, depth, finish }: ApplianceToBuild, surface: number): Layer[] {
  const { front, side } = surfacesOf(finish);
  const plate = 0.004;
  const back = -depth / 2;
  const middle = height - BACK_PANEL.height / 2;
  const display = [width * BACK_PANEL.displayShare, BACK_PANEL.height * 0.36, plate] as const;
  const edges = onBothSides((end) => [
    box(
      [plate, height - surface, BACK_PANEL.depth],
      [(end * (width - plate)) / 2, surface, back + BACK_PANEL.depth / 2],
    ),
  ]);
  const deep = BACK_PANEL.depth - plate;
  return [
    { ...side, parts: edges },
    {
      ...front,
      grain: "x",
      parts: [box([width - plate * 2, height - surface, deep], [0, surface, back + deep / 2])],
    },
    { ...GLASS, parts: [box([...display], [0, middle - display[1] / 2, back + deep + plate / 2])] },
  ];
}
