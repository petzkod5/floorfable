import { BoxGeometry, LatheGeometry, Vector2 } from "three";
import type { BufferGeometry } from "three";

import type { ApplianceFinish } from "../../../lib/plan/furniture/appliances.ts";
import { finishPart } from "../products/part-shapes.ts";
import type { Triple } from "../products/part-shapes.ts";
import type { Layer } from "../products/product-model.ts";
import { surfacesOf } from "./surfaces.ts";

const PROFILE = [
  [0.0245, 0],
  [0.0195, 0.006],
  [0.018, 0.027],
  [0.0165, 0.029],
  [0, 0.029],
] as const;
const SIDES = 14;
const POINTER = { width: 0.0025, length: 0.013, top: 0.0298, outward: 0.0085 };
const TOWARD_YOU = Math.PI / 2;

export function frontKnobs(places: Triple[], finish: ApplianceFinish): Layer[] {
  return knobs(places, finish, TOWARD_YOU);
}

export function standingKnobs(places: Triple[], finish: ApplianceFinish): Layer[] {
  return knobs(places, finish, 0);
}

function knobs(places: Triple[], finish: ApplianceFinish, tilt: number): Layer[] {
  const { handle, pointer } = surfacesOf(finish);
  return [
    { ...handle, parts: places.map((at) => finishPart(knobShape(), at, { tilt })) },
    { ...pointer, parts: places.map((at) => finishPart(pointerShape(), at, { tilt })) },
  ];
}

function knobShape(): BufferGeometry {
  return new LatheGeometry(
    PROFILE.map(([out, up]) => new Vector2(out, up)),
    SIDES,
  );
}

function pointerShape(): BufferGeometry {
  const { width, length, top, outward } = POINTER;
  const thickness = 0.002;
  return new BoxGeometry(width, thickness, length).translate(0, top - thickness / 2, -outward);
}
