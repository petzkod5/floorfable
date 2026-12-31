import { CatmullRomCurve3, CylinderGeometry, TubeGeometry, Vector3 } from "three";
import type { BufferGeometry } from "three";

import { TAP_LOOKS } from "../../../lib/plan/furniture/vanities.ts";
import type { TapFinish } from "../../../lib/plan/furniture/vanities.ts";
import { finishPart, rod } from "../products/part-shapes.ts";
import type { Triple } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";

const FLANGE = { radius: 0.025, height: 0.008, sides: 16 };
const SPOUT = { radius: 0.0105, sides: 8, steps: 14 };
const STEM = 0.105;
const BEND = 0.055;
const TIP = 0.085;
const LEVER = { length: 0.06, radius: 0.006, up: 0.04 };
const BEND_STEPS = 6;

export function tapSurface(finish: TapFinish): Pick<Layer, "color" | "finish"> {
  return { color: TAP_LOOKS[finish].color, finish: finish === "black" ? "painted" : "metal" };
}

export function tapParts([x, y, z]: Triple): BufferGeometry[] {
  const { radius, height, sides } = FLANGE;
  return [
    finishPart(new CylinderGeometry(radius, radius, height, sides), [x, y + height / 2, z]),
    finishPart(new TubeGeometry(spoutPath(), SPOUT.steps, SPOUT.radius, SPOUT.sides), [x, y, z]),
    finishPart(new CylinderGeometry(SPOUT.radius, SPOUT.radius, SPOUT.radius, SPOUT.sides), [x, y + TIP, z + BEND * 2]),
    rod([LEVER.length, LEVER.radius], [x + LEVER.length / 2, y + LEVER.up, z]),
  ];
}

function spoutPath(): CatmullRomCurve3 {
  const bend = Array.from({ length: BEND_STEPS + 1 }, (_, step) => {
    const turn = (step / BEND_STEPS) * Math.PI;
    return new Vector3(0, STEM + BEND * Math.sin(turn), BEND * (1 - Math.cos(turn)));
  });
  return new CatmullRomCurve3([new Vector3(0, 0, 0), ...bend, new Vector3(0, TIP, BEND * 2)]);
}
