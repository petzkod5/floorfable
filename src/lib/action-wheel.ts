export type Push = { x: number; y: number };

export const WHEEL_RADIUS = 100;

const SMALLEST_PUSH = 36;
const WIDEST_REACH = Math.PI / 3;
const FULL_TURN = Math.PI * 2;
const GAP = 14;

export function placeOnWheel(index: number, count: number): Push {
  const angle = (index / count) * FULL_TURN;
  return { x: Math.sin(angle) * WHEEL_RADIUS, y: -Math.cos(angle) * WHEEL_RADIUS };
}

export function pushFurther(push: Push, by: Push, furthest = WHEEL_RADIUS): Push {
  const x = push.x + by.x;
  const y = push.y + by.y;
  const shrink = Math.min(1, furthest / Math.max(Math.hypot(x, y), 1));
  return { x: x * shrink, y: y * shrink };
}

export function optionToward({ x, y }: Push, count: number): number | null {
  if (count === 0 || Math.hypot(x, y) < SMALLEST_PUSH) {
    return null;
  }
  const slice = FULL_TURN / count;
  const angle = Math.atan2(x, -y);
  const nearest = Math.round(angle / slice);
  const isAimedAt = Math.abs(angle - nearest * slice) <= WIDEST_REACH;
  return isAimedAt ? (nearest + count) % count : null;
}

export function wedgeOutline(index: number, count: number, { inner, outer }: { inner: number; outer: number }): string {
  const middle = (index / count) * FULL_TURN;
  const reach = Math.min(FULL_TURN / count / 2, WIDEST_REACH);
  const corner = (radius: number, side: 1 | -1): string => {
    const angle = middle + side * (reach - GAP / 2 / radius);
    return `${(Math.sin(angle) * radius).toFixed(2)} ${(-Math.cos(angle) * radius).toFixed(2)}`;
  };
  return [
    `M ${corner(outer, -1)}`,
    `A ${outer} ${outer} 0 0 1 ${corner(outer, 1)}`,
    `L ${corner(inner, 1)}`,
    `A ${inner} ${inner} 0 0 0 ${corner(inner, -1)}`,
    "Z",
  ].join(" ");
}
