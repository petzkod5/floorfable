export type NameFit = "full" | "name" | "none";
export type ScreenSpot = { x: number; y: number };
export type NameSize = { width: number; height: number };
export type NameBox = ScreenSpot & NameSize;
export type NameToFit = {
  middle: ScreenSpot;
  sizes: Record<Exclude<NameFit, "none">, NameSize>;
  before: NameFit | null;
};

const ROOM_TO_GROW = 12;

export function fitNames(largestFirst: NameToFit[]): NameFit[] {
  const names = largestFirst.map(({ middle, sizes, before }) => ({
    before,
    short: { ...middle, ...sizes.name },
    full: { ...middle, ...sizes.full },
  }));
  const shown = new Map<number, NameBox>();
  for (const [order, { short, before }] of names.entries()) {
    if (isClear(short, before === "none" ? ROOM_TO_GROW : 0, [...shown.values()])) {
      shown.set(order, short);
    }
  }
  return names.map(({ full, before }, order) => {
    if (!shown.has(order)) {
      return "none";
    }
    const others = [...shown].flatMap(([other, box]) => (other === order ? [] : [box]));
    if (!isClear(full, before === "full" || before === null ? 0 : ROOM_TO_GROW, others)) {
      return "name";
    }
    shown.set(order, full);
    return "full";
  });
}

export function nearestName(boxes: NameBox[], spot: ScreenSpot, reach: number): number | null {
  const distances = boxes.map((box) => distanceTo(box, spot));
  const nearest = Math.min(...distances);
  return nearest <= reach ? distances.indexOf(nearest) : null;
}

function isClear(box: NameBox, gap: number, others: NameBox[]): boolean {
  return others.every(
    (other) =>
      Math.abs(box.x - other.x) >= (box.width + other.width) / 2 + gap ||
      Math.abs(box.y - other.y) >= (box.height + other.height) / 2 + gap,
  );
}

function distanceTo({ x, y, width, height }: NameBox, spot: ScreenSpot): number {
  const across = Math.max(Math.abs(spot.x - x) - width / 2, 0);
  const down = Math.max(Math.abs(spot.y - y) - height / 2, 0);
  return Math.hypot(across, down);
}
