import { BufferAttribute, BufferGeometry, MathUtils, RingGeometry } from "three";
import type { GridHelper } from "three";

export type Fade = { near: number; far: number };
type Center = { x: number; z: number };

const HALF_LINE = 0.012;
const SPOKES = 96;
const RINGS = 32;

export function linesAsStrips({ geometry }: GridHelper): BufferGeometry {
  const lines = geometry.getAttribute("position");
  const corners: number[] = [];
  for (let end = 0; end + 1 < lines.count; end += 2) {
    const from = { x: lines.getX(end), z: lines.getZ(end) };
    const to = { x: lines.getX(end + 1), z: lines.getZ(end + 1) };
    const length = Math.hypot(to.x - from.x, to.z - from.z);
    const aside = { x: ((to.z - from.z) / length) * HALF_LINE, z: ((from.x - to.x) / length) * HALF_LINE };
    const [nearLeft, nearRight] = [
      [from.x - aside.x, 0, from.z - aside.z],
      [from.x + aside.x, 0, from.z + aside.z],
    ];
    const [farLeft, farRight] = [
      [to.x - aside.x, 0, to.z - aside.z],
      [to.x + aside.x, 0, to.z + aside.z],
    ];
    corners.push(...nearLeft, ...farRight, ...nearRight, ...nearLeft, ...farLeft, ...farRight);
  }
  const strips = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(corners), 3));
  const upward = Array.from({ length: corners.length / 3 }, () => [0, 1, 0]).flat();
  return strips.setAttribute("normal", new BufferAttribute(new Float32Array(upward), 3));
}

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
