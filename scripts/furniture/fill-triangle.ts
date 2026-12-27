import { itemAt } from "../../src/lib/item-at.ts";

export type Canvas = { width: number; height: number; color: Uint8Array; depth: Float32Array };
export type Corner = { x: number; y: number; depth: number };

const OPAQUE = 255;

export function fillTriangle(canvas: Canvas, corners: Corner[], paint: [number, number, number]): void {
  const [first, second, third] = [itemAt(corners, 0), itemAt(corners, 1), itemAt(corners, 2)];
  const area = sideOf(first, second, third);
  if (area === 0) {
    return;
  }
  const across = pixelsUnder(
    corners.map(({ x }) => x),
    canvas.width,
  );
  const down = pixelsUnder(
    corners.map(({ y }) => y),
    canvas.height,
  );
  for (let y = down.from; y < down.to; y++) {
    for (let x = across.from; x < across.to; x++) {
      const spot = { x: x + 0.5, y: y + 0.5 };
      const shares = [sideOf(second, third, spot), sideOf(third, first, spot), sideOf(first, second, spot)];
      if (shares.every((share) => share / area >= 0)) {
        const depth = shares.reduce((sum, share, index) => sum + (share / area) * itemAt(corners, index).depth, 0);
        paintPixel(canvas, y * canvas.width + x, { depth, paint });
      }
    }
  }
}

function paintPixel(canvas: Canvas, pixel: number, { depth, paint }: { depth: number; paint: number[] }): void {
  if (depth > (canvas.depth[pixel] ?? Infinity)) {
    canvas.depth[pixel] = depth;
    canvas.color.set([...paint, OPAQUE], pixel * 4);
  }
}

function pixelsUnder(places: number[], limit: number): { from: number; to: number } {
  return { from: Math.max(0, Math.floor(Math.min(...places))), to: Math.min(limit, Math.ceil(Math.max(...places))) };
}

function sideOf(start: Omit<Corner, "depth">, end: Omit<Corner, "depth">, spot: Omit<Corner, "depth">): number {
  return (end.x - start.x) * (spot.y - start.y) - (end.y - start.y) * (spot.x - start.x);
}
