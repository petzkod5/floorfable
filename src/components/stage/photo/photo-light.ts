import {
  Color,
  DataTexture,
  DataUtils,
  DirectionalLight,
  HalfFloatType,
  HemisphereLight,
  RGBAFormat,
  Vector3,
} from "three";
import type { Object3D, Scene } from "three";

export type Surroundings = { sky: DataTexture; fromAbove: Color };

type Glow = { color: Color; toward: Vector3 };
export type Ambient = { above: Color; below: Color; glows: Glow[] };

const COLUMNS = 64;
const ROWS = 32;
const GLOW_FOCUS = 4;

export function surroundingLight(scene: Scene): Surroundings {
  const ambient = readAmbient(scene);
  const numbers = new Uint16Array(COLUMNS * ROWS * 4);
  for (let texel = 0; texel < COLUMNS * ROWS; texel++) {
    const light = lightFrom(ambient, spotAt(texel).toward);
    const color = [...light.toArray(), 1].map((number) => DataUtils.toHalfFloat(number));
    numbers.set(color, texel * 4);
  }
  const sky = new DataTexture(numbers, COLUMNS, ROWS, RGBAFormat, HalfFloatType);
  sky.needsUpdate = true;
  return { sky, fromAbove: totalFromAbove(ambient) };
}

export function totalFromAbove(ambient: Ambient): Color {
  const total = new Color(0, 0, 0);
  for (let texel = 0; texel < COLUMNS * ROWS; texel++) {
    const { toward, size } = spotAt(texel);
    total.add(lightFrom(ambient, toward).multiplyScalar((Math.max(0, toward.y) * size) / Math.PI));
  }
  return total;
}

function spotAt(texel: number): { toward: Vector3; size: number } {
  const down = (1 - (Math.floor(texel / COLUMNS) + 0.5) / ROWS) * Math.PI;
  const around = (((texel % COLUMNS) + 0.5) / COLUMNS - 0.5) * 2 * Math.PI;
  const across = Math.sin(down);
  return {
    toward: new Vector3(across * Math.cos(around), Math.cos(down), across * Math.sin(around)),
    size: across * (Math.PI / ROWS) * ((2 * Math.PI) / COLUMNS),
  };
}

export function isSun(thing: Object3D): thing is DirectionalLight {
  return thing instanceof DirectionalLight && thing.castShadow;
}

export function readAmbient(scene: Scene): Ambient {
  const room = scene.environment ? scene.environmentIntensity : 0;
  const ambient: Ambient = { above: new Color(room, room, room), below: new Color(room, room, room), glows: [] };
  scene.traverseVisible((thing) => {
    if (thing instanceof HemisphereLight) {
      ambient.above.add(thing.color.clone().multiplyScalar(thing.intensity / Math.PI));
      ambient.below.add(thing.groundColor.clone().multiplyScalar(thing.intensity / Math.PI));
    } else if (thing instanceof DirectionalLight && !isSun(thing)) {
      ambient.glows.push(softGlow(thing));
    }
  });
  return ambient;
}

function softGlow({ color, intensity, matrixWorld, target }: DirectionalLight): Glow {
  const toward = new Vector3().setFromMatrixPosition(matrixWorld);
  toward.sub(new Vector3().setFromMatrixPosition(target.matrixWorld)).normalize();
  const strength = (intensity * (GLOW_FOCUS + 2)) / (2 * Math.PI);
  return { color: color.clone().multiplyScalar(strength), toward };
}

export function lightFrom({ above, below, glows }: Ambient, toward: Vector3): Color {
  const light = below.clone().lerp(above, toward.y / 2 + 0.5);
  for (const glow of glows) {
    const share = Math.max(0, toward.dot(glow.toward)) ** GLOW_FOCUS;
    light.add(glow.color.clone().multiplyScalar(share));
  }
  return light;
}
