import { ExtrudeGeometry, Shape, Vector2 } from "three";
import type { BufferGeometry } from "three";

import type { ApplianceFinish } from "../../../lib/plan/furniture/appliances.ts";
import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { box, finishPart } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import type { Layer } from "../products/product-model.ts";
import { surfacesOf } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

const TOP_DEPTH = inches(12);
const FLUE = { width: inches(11), depth: inches(10) };
const SLOPE = inches(9);
const LIP = inches(2);
const RIM = inches(0.75);
const PLATE = 0.004;
const FILTERS = { fromSide: 0.05, fromBack: 0.05, share: 0.62, apart: 0.01 };
const LAMPS = { fromFront: 0.07, width: 0.09, depth: 0.05, outShare: 0.3 };
const BUTTONS = { across: [-1.5, -0.5, 0.5, 1.5], apart: 0.03, size: 0.014, reach: 0.004 };
const FILTER = { color: "#8f9194", finish: "metal" } as const;
const LAMP = { color: "#f3ead6", finish: "painted" } as const;

export function underCabinetHoodLayers(hood: ApplianceToBuild): ApplianceLayers {
  const { height, depth } = hood;
  const [back, face] = [-depth / 2, depth / 2];
  const outline: [number, number][] = [
    [back, RIM],
    [face, RIM],
    [face, LIP],
    [back + TOP_DEPTH, height],
    [back, height],
  ];
  return hoodWith(hood, [acrossWidth(outline, hood.width)]);
}

export function chimneyHoodLayers(hood: ApplianceToBuild): ApplianceLayers {
  const { width, height, depth } = hood;
  const flueFrom = LIP + SLOPE;
  return hoodWith(hood, [
    box([width, LIP - RIM, depth], [0, RIM, 0]),
    slopeToFlue(hood),
    box([FLUE.width, height - flueFrom, FLUE.depth], [0, flueFrom, (FLUE.depth - depth) / 2]),
  ]);
}

function hoodWith(hood: ApplianceToBuild, shell: BufferGeometry[]): ApplianceLayers {
  return {
    body: [{ ...surfacesOf(hood.finish).front, grain: "x", parts: [...shell, ...rim(hood)] }, ...underside(hood)],
    grips: [buttons(hood.finish, hood.depth / 2)],
  };
}

function acrossWidth(outline: [number, number][], width: number): BufferGeometry {
  const shape = new Shape(outline.map(([out, up]) => new Vector2(out, up)));
  const solid = new ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  return finishPart(solid, [width / 2, 0, 0], { turn: -Math.PI / 2 });
}

function slopeToFlue({ width, depth }: ApplianceToBuild): BufferGeometry {
  const shape = box([width, SLOPE, depth], [0, LIP, 0]);
  const corners = shape.getAttribute("position");
  for (let corner = 0; corner < corners.count; corner++) {
    if (corners.getY(corner) > LIP + SLOPE / 2) {
      const fromBack = ((corners.getZ(corner) + depth / 2) * FLUE.depth) / depth;
      corners.setX(corner, (corners.getX(corner) * FLUE.width) / width);
      corners.setZ(corner, fromBack - depth / 2);
    }
  }
  shape.computeVertexNormals();
  return shape;
}

function rim({ width, depth }: ApplianceToBuild): BufferGeometry[] {
  return onBothSides((side) => [
    box([width, RIM, RIM], [0, 0, (side * (depth - RIM)) / 2]),
    box([RIM, RIM, depth - RIM * 2], [(side * (width - RIM)) / 2, 0, 0]),
  ]);
}

function underside({ width, depth }: ApplianceToBuild): Layer[] {
  const { fromSide, fromBack, share, apart } = FILTERS;
  const each = width / 2 - fromSide - apart / 2;
  const deep = depth * share;
  const bottom = RIM - PLATE;
  return [
    {
      ...FILTER,
      parts: onBothSides((side) => [
        box([each, PLATE, deep], [(side * (each + apart)) / 2, bottom, fromBack + (deep - depth) / 2]),
      ]),
    },
    {
      ...LAMP,
      parts: onBothSides((side) => [
        box([LAMPS.width, PLATE, LAMPS.depth], [side * width * LAMPS.outShare, bottom, depth / 2 - LAMPS.fromFront]),
      ]),
    },
  ];
}

function buttons(finish: ApplianceFinish, face: number): Layer {
  const { across, apart, size, reach } = BUTTONS;
  const from = (RIM + LIP - size) / 2;
  return {
    ...surfacesOf(finish).handle,
    parts: across.map((step) => box([size, size, reach], [step * apart, from, face + reach / 2])),
  };
}
