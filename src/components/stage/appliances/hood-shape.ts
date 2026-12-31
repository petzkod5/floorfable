import { CylinderGeometry, ExtrudeGeometry, Shape, Vector2 } from "three";
import type { BufferGeometry } from "three";

import type { ApplianceFinish } from "../../../lib/plan/furniture/appliances.ts";
import { inches } from "../../../lib/plan/furniture/cabinets.ts";
import { box, finishPart } from "../products/part-shapes.ts";
import { onBothSides } from "../products/product-model.ts";
import type { Layer } from "../products/product-model.ts";
import { panel } from "./panel.ts";
import { SHADOW, surfacesOf } from "./surfaces.ts";
import type { ApplianceLayers, ApplianceToBuild } from "./surfaces.ts";

const TOP_DEPTH = inches(12);
const FLUE = { width: inches(11), depth: inches(10) };
const SLOPE = inches(9);
const LIP = inches(2);
const RIM = inches(0.75);
const PLATE = 0.004;
const FILTERS = { fromSide: 0.05, fromBack: 0.05, share: 0.62, apart: 0.01 };
const LAMPS = { fromFront: 0.07, radius: 0.032, outShare: 0.3 };
const BAFFLE = { apart: 0.034, width: 0.024 };
const SLEEVE = 0.004;
const SEAM_SHARE = 0.55;
const BUTTONS = { across: [-1.5, -0.5, 0.5, 1.5], apart: 0.03, radius: 0.007, reach: 0.004 };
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
  const { height, depth } = hood;
  const flueFrom = LIP + SLOPE;
  const seam = flueFrom + (height - flueFrom) * SEAM_SHARE;
  return hoodWith(hood, [
    lip(hood),
    slopeToFlue(hood),
    flue(depth, { from: flueFrom, to: seam }, 0),
    flue(depth, { from: seam, to: height }, SLEEVE),
  ]);
}

function lip({ width, depth }: ApplianceToBuild): BufferGeometry {
  const half = width / 2;
  return panel({ left: -half, right: half, from: RIM, to: LIP }, { face: depth / 2, thickness: depth });
}

function flue(depth: number, { from, to }: { from: number; to: number }, sleeve: number): BufferGeometry {
  const half = FLUE.width / 2 - sleeve;
  const deep = FLUE.depth - sleeve;
  return panel({ left: -half, right: half, from, to }, { face: deep - depth / 2, thickness: deep, round: 0.002 });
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
  const z = fromBack + (deep - depth) / 2;
  const count = Math.floor(each / BAFFLE.apart);
  const bafflesOn = (side: number): BufferGeometry[] =>
    Array.from({ length: count }, (_, index) =>
      box([BAFFLE.width, PLATE, deep], [side * (apart / 2 + BAFFLE.apart * (index + 0.5)), RIM - PLATE * 1.5, z]),
    );
  return [
    { ...SHADOW, parts: [box([width - RIM * 2, PLATE / 2, depth - RIM * 2], [0, RIM - PLATE / 2, 0])] },
    { ...FILTER, parts: onBothSides((side) => bafflesOn(side)) },
    { ...LAMP, parts: onBothSides((side) => [lampAt(side * width * LAMPS.outShare, depth / 2 - LAMPS.fromFront)]) },
  ];
}

function lampAt(x: number, z: number): BufferGeometry {
  return finishPart(new CylinderGeometry(LAMPS.radius, LAMPS.radius, PLATE, 20), [x, RIM - PLATE, z]);
}

function buttons(finish: ApplianceFinish, face: number): Layer {
  const { across, apart, radius, reach } = BUTTONS;
  const button = (x: number): BufferGeometry =>
    finishPart(new CylinderGeometry(radius, radius, reach, 14), [x, (RIM + LIP) / 2, face + reach / 2], {
      tilt: Math.PI / 2,
    });
  return { ...surfacesOf(finish).handle, parts: across.map((step) => button(step * apart)) };
}
