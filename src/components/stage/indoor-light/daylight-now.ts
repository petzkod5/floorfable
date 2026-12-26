import { Color, Vector3 } from "three";
import type { DirectionalLight, Scene } from "three";

import { LAMP_COLOR, lampLight } from "../lamps.ts";
import { isSun, lightFrom, readAmbient } from "../photo/photo-light.ts";
import type { Ambient } from "../photo/photo-light.ts";
import { SKY_AROUND, SKY_PARTS, SKY_UPWARD } from "./chart.ts";
import type { Triple } from "./chart.ts";
import type { Sun } from "./light-solver.ts";

export type Daylight = { name: string; ambient: Ambient; sun: Sun; lamps: Triple };

const NO_SUN: Sun = { toward: [0, 1, 0], color: [0, 0, 0] };

export function daylightNow(scene: Scene): Daylight {
  const ambient = readAmbient(scene);
  const sun = findSun(scene);
  const { r: red, g: green, b: blue } = LAMP_COLOR.clone().multiplyScalar(lampLight.value);
  return { name: `${nameOf(ambient, sun)} ${lampLight.value.toFixed(3)}`, ambient, sun, lamps: [red, green, blue] };
}

function nameOf({ above, below, glows }: Ambient, { toward, color }: Sun): string {
  const lights = glows.flatMap((glow) => [...glow.color.toArray(), ...glow.toward.toArray()]);
  const numbers = [...above.toArray(), ...below.toArray(), ...lights, ...toward, ...color];
  return numbers.map((number) => number.toFixed(3)).join(" ");
}

export function skyColors(ambient: Ambient): Float32Array<ArrayBuffer> {
  const colors = Array.from({ length: SKY_PARTS }, (_, part) => lightFrom(ambient, middleOfPart(part)).toArray());
  return new Float32Array(colors.flat());
}

function middleOfPart(part: number): Vector3 {
  const y = (Math.floor(part / SKY_AROUND) + 0.5) / SKY_UPWARD - 1;
  const around = (((part % SKY_AROUND) + 0.5) / SKY_AROUND - 0.5) * 2 * Math.PI;
  const across = Math.sqrt(1 - y * y);
  return new Vector3(across * Math.cos(around), y, across * Math.sin(around));
}

export function findSun(scene: Scene): Sun {
  const suns: DirectionalLight[] = [];
  scene.traverseVisible((thing) => {
    if (isSun(thing)) {
      suns.push(thing);
    }
  });
  const [sun] = suns;
  if (!sun) {
    return NO_SUN;
  }
  const toward = new Vector3().setFromMatrixPosition(sun.matrixWorld);
  toward.sub(new Vector3().setFromMatrixPosition(sun.target.matrixWorld)).normalize();
  const color = new Color().copy(sun.color).multiplyScalar(sun.intensity);
  return { toward: [toward.x, toward.y, toward.z], color: [color.r, color.g, color.b] };
}
