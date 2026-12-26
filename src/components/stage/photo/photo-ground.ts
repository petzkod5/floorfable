import { BufferAttribute, DataTexture, MathUtils, Vector3 } from "three";
import type { BufferGeometry, Matrix4 } from "three";

export type Fade = { near: number; far: number };
type Center = { x: number; z: number };
type Spread = { far: number; matrix: Matrix4 };

const PIXELS = 256;

export function spreadAround(ground: BufferGeometry, { x, z }: Center, { far, matrix }: Spread): BufferGeometry {
  const places = ground.getAttribute("position");
  const spots = new BufferAttribute(new Float32Array(places.count * 2), 2);
  const place = new Vector3();
  for (let corner = 0; corner < places.count; corner++) {
    place.fromBufferAttribute(places, corner).applyMatrix4(matrix);
    spots.setXY(corner, (place.x - x) / (far * 2) + 0.5, (place.z - z) / (far * 2) + 0.5);
  }
  return ground.setAttribute("uv", spots);
}

export function fadingPicture({ near, far }: Fade): DataTexture {
  const colors = Array.from({ length: PIXELS ** 2 }, (_, pixel) => {
    const across = placeOf(pixel % PIXELS) * far;
    const along = placeOf(Math.floor(pixel / PIXELS)) * far;
    const opacity = 1 - MathUtils.smoothstep(Math.hypot(across, along), near, far);
    return [0, Math.round(opacity * 255), 0, 255];
  });
  const picture = new DataTexture(new Uint8Array(colors.flat()), PIXELS, PIXELS);
  picture.needsUpdate = true;
  return picture;
}

function placeOf(pixel: number): number {
  return ((pixel + 0.5) / PIXELS) * 2 - 1;
}
