import type { Bounds, Spot } from "../../../lib/plan/geometry.ts";
import type { Plan } from "../../../lib/plan/model.ts";

export function frameAround({ width, depth }: Plan, margin: number): Bounds {
  const across = width / 2 + margin;
  const down = depth / 2 + margin;
  return { left: -across, right: across, top: -down, bottom: down };
}

export function widen({ left, right, top, bottom }: Bounds, by: number): Bounds {
  return { left: left - by, right: right + by, top: top - by, bottom: bottom + by };
}

export function spotUnder(
  drawing: SVGSVGElement,
  { clientX, clientY }: { clientX: number; clientY: number },
): Spot | null {
  const toPlan = drawing.getScreenCTM()?.inverse();
  if (!toPlan) {
    return null;
  }
  const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(toPlan);
  return { x, z: y };
}
