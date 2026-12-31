import { itemAt } from "../../../lib/item-at.ts";
import type { TileTurn } from "../../../lib/plan/furniture/backsplashes.ts";
import type { SplashPanel } from "../../../lib/plan/furniture/catalog.ts";
import type { TiledPattern } from "../../../lib/plan/furniture/tile-sizes.ts";
import { angleOf, layTiles, rectangle } from "./tile-layouts.ts";
import type { Range, WallPoint } from "./tile-layouts.ts";

type Axis = keyof WallPoint;
type Edge = { axis: Axis; limit: number; keeps: 1 | -1 };

const NARROWEST = 0.002;

export function tileOutlines(panel: SplashPanel, pattern: TiledPattern, turned: TileTurn): WallPoint[][] {
  const { width, bottom, top, pastRepeat, countertop } = panel;
  const origin = { along: -pastRepeat, up: countertop };
  const angle = angleOf(pattern, turned);
  const edges: Edge[] = [
    { axis: "along", limit: 0, keeps: 1 },
    { axis: "along", limit: width, keeps: -1 },
    { axis: "up", limit: bottom, keeps: 1 },
    { axis: "up", limit: top, keeps: -1 },
  ];
  const corners = rectangle([0, width], [bottom, top]).map(({ along, up }) =>
    rotate({ along: along - origin.along, up: up - origin.up }, -angle),
  );
  return layTiles(pattern, { along: rangeOf(corners, "along"), up: rangeOf(corners, "up") })
    .map((tile) => tile.map((corner) => rotate(corner, angle)))
    .map((tile) => tile.map(({ along, up }) => ({ along: along + origin.along, up: up + origin.up })))
    .map((tile) => cutTo(tile, edges))
    .filter((tile) => isWideEnough(tile));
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

function rangeOf(points: WallPoint[], axis: Axis): Range {
  const places = points.map((point) => point[axis]);
  return [Math.min(...places), Math.max(...places)];
}
