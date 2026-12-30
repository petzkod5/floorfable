import { itemAt } from "../../../lib/item-at.ts";
import type { BacksplashPattern, TileTurn } from "../../../lib/plan/furniture/backsplashes.ts";
import type { SplashPanel } from "../../../lib/plan/furniture/catalog.ts";

export type TiledPattern = Exclude<BacksplashPattern, "slab">;
export type WallPoint = { along: number; up: number };
type Tiling = { width: number; height: number; shift: number };
type Axis = keyof WallPoint;
type Edge = { axis: Axis; limit: number; keeps: 1 | -1 };

const JOINT = 0.003;
const NARROWEST = 0.002;
const TILINGS: Record<TiledPattern, Tiling> = {
  subway: { width: 0.1524, height: 0.0762, shift: 0.5 },
  stacked: { width: 0.1524, height: 0.0762, shift: 0 },
  square: { width: 0.1016, height: 0.1016, shift: 0 },
};

export function tileOutlines(panel: SplashPanel, pattern: TiledPattern, turned: TileTurn): WallPoint[][] {
  const { width, bottom, top, pastRepeat, countertop } = panel;
  const origin = { along: -pastRepeat, up: countertop };
  const angle = (turned * Math.PI) / 180;
  const edges: Edge[] = [
    { axis: "along", limit: 0, keeps: 1 },
    { axis: "along", limit: width, keeps: -1 },
    { axis: "up", limit: bottom, keeps: 1 },
    { axis: "up", limit: top, keeps: -1 },
  ];
  const corners = rectangle([0, width], [bottom, top]).map(({ along, up }) =>
    rotate({ along: along - origin.along, up: up - origin.up }, -angle),
  );
  return tilesOver(corners, TILINGS[pattern])
    .map((tile) => tile.map((corner) => rotate(corner, angle)))
    .map((tile) => tile.map(({ along, up }) => ({ along: along + origin.along, up: up + origin.up })))
    .map((tile) => cutTo(tile, edges))
    .filter((tile) => isWideEnough(tile));
}

function tilesOver(corners: WallPoint[], { width, height, shift }: Tiling): WallPoint[][] {
  const [left, right] = rangeOf(corners, "along");
  const [low, high] = rangeOf(corners, "up");
  return countsBetween(low / height, high / height).flatMap((row) => {
    const start = row % 2 === 0 ? 0 : shift * width;
    return countsBetween((left - start) / width, (right - start) / width).map((column) =>
      rectangle(
        [start + column * width + JOINT / 2, start + (column + 1) * width - JOINT / 2],
        [row * height + JOINT / 2, (row + 1) * height - JOINT / 2],
      ),
    );
  });
}

function countsBetween(from: number, to: number): number[] {
  const first = Math.floor(from);
  return Array.from({ length: Math.ceil(to) - first }, (_, index) => first + index);
}

function rectangle([left, right]: [number, number], [bottom, top]: [number, number]): WallPoint[] {
  return [
    { along: left, up: bottom },
    { along: right, up: bottom },
    { along: right, up: top },
    { along: left, up: top },
  ];
}

function rotate({ along, up }: WallPoint, angle: number): WallPoint {
  const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
  return { along: along * cosine - up * sine, up: along * sine + up * cosine };
}

function cutTo(tile: WallPoint[], edges: Edge[]): WallPoint[] {
  let left = tile;
  for (const edge of edges) {
    left = cutAt(left, edge);
  }
  return left;
}

function cutAt(outline: WallPoint[], { axis, limit, keeps }: Edge): WallPoint[] {
  const past = (point: WallPoint): number => (point[axis] - limit) * keeps;
  return outline.flatMap((point, index) => {
    const before = itemAt(outline, (index + outline.length - 1) % outline.length);
    const [here, there] = [past(point), past(before)];
    const crossing = here * there < 0 ? [between(before, point, there / (there - here))] : [];
    return here >= 0 ? [...crossing, point] : crossing;
  });
}

function between(from: WallPoint, to: WallPoint, share: number): WallPoint {
  return { along: from.along + (to.along - from.along) * share, up: from.up + (to.up - from.up) * share };
}

function isWideEnough(outline: WallPoint[]): boolean {
  return (["along", "up"] as const).every((axis) => {
    const [from, to] = rangeOf(outline, axis);
    return to - from > NARROWEST;
  });
}

function rangeOf(points: WallPoint[], axis: Axis): [number, number] {
  const places = points.map((point) => point[axis]);
  return [Math.min(...places), Math.max(...places)];
}
