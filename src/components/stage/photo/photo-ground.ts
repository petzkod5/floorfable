import { BufferAttribute, MathUtils, RingGeometry } from "three";
import type { BufferGeometry } from "three";

export type Fade = { near: number; far: number };
type Center = { x: number; z: number };

const SPOKES = 96;
const RINGS = 32;

export function fadingGround({ x, z }: Center, { near, far }: Fade): BufferGeometry {
  const ground = new RingGeometry(0, far, SPOKES, RINGS).rotateX(-Math.PI / 2);
  const places = ground.getAttribute("position");
  const colors = new BufferAttribute(new Float32Array(places.count * 4).fill(1), 4);
  for (let corner = 0; corner < places.count; corner++) {
    const away = Math.hypot(places.getX(corner), places.getZ(corner));
    colors.setW(corner, 1 - MathUtils.smoothstep(away, near, far));
  }
  return ground.setAttribute("color", colors).translate(x, 0, z);
}
