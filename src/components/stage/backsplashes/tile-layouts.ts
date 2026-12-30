import type { TileTurn } from "../../../lib/plan/furniture/backsplashes.ts";
import { TILE_SIZES } from "../../../lib/plan/furniture/tile-sizes.ts";
import type { TiledPattern } from "../../../lib/plan/furniture/tile-sizes.ts";

export type WallPoint = { along: number; up: number };
export type Range = [number, number];
type Area = { along: Range; up: Range };
type Layout = (area: Area) => WallPoint[][];
type Cell = { column: number; row: number };

const JOINT = 0.003;
const HERRINGBONE_REPEAT = 4;
const LEVEL_TILE = 0;
const UPRIGHT_TILE = 3;
const LEANS: Partial<Record<TiledPattern, number>> = { herringbone: 45 };
const LAYOUTS: Record<TiledPattern, Layout> = {
  subway: (area) => rowsOf("subway", 0.5, area),
  stacked: (area) => rowsOf("stacked", 0, area),
  square: (area) => rowsOf("square", 0, area),
  herringbone,
  hexagon: hexagons,
};

export function layTiles(pattern: TiledPattern, area: Area): WallPoint[][] {
  return LAYOUTS[pattern](area);
}

export function angleOf(pattern: TiledPattern, turned: TileTurn): number {
  return ((turned + (LEANS[pattern] ?? 0)) * Math.PI) / 180;
}

export function rectangle([left, right]: Range, [bottom, top]: Range): WallPoint[] {
  return [
    { along: left, up: bottom },
    { along: right, up: bottom },
    { along: right, up: top },
    { along: left, up: top },
  ];
}

function rowsOf(pattern: TiledPattern, shift: number, { along: [left, right], up: [low, high] }: Area): WallPoint[][] {
  const { width, height } = TILE_SIZES[pattern];
  return countsBetween(low / height, high / height).flatMap((row) => {
    const start = row % 2 === 0 ? 0 : shift * width;
    return countsBetween((left - start) / width, (right - start) / width).map((column) =>
      withJoint([start + column * width, start + (column + 1) * width], [row * height, (row + 1) * height]),
    );
  });
}

function herringbone({ along: [left, right], up: [low, high] }: Area): WallPoint[][] {
  const { width, height: cell } = TILE_SIZES.herringbone;
  const tileAt = ({ column, row }: Cell): WallPoint[][] => {
    const [start, bottom] = [column * cell, row * cell];
    const place = (((column - row) % HERRINGBONE_REPEAT) + HERRINGBONE_REPEAT) % HERRINGBONE_REPEAT;
    if (place === LEVEL_TILE) {
      return [withJoint([start, start + width], [bottom, bottom + cell])];
    }
    return place === UPRIGHT_TILE ? [withJoint([start, start + cell], [bottom, bottom + width])] : [];
  };
  return countsBetween(low / cell - 1, high / cell).flatMap((row) =>
    countsBetween(left / cell - 1, right / cell).flatMap((column) => tileAt({ column, row })),
  );
}

function hexagons({ along: [left, right], up: [low, high] }: Area): WallPoint[][] {
  const { width, height } = TILE_SIZES.hexagon;
  const betweenRows = height * 0.75;
  return countsBetween(low / betweenRows - 1, high / betweenRows + 1).flatMap((row) => {
    const start = row % 2 === 0 ? 0 : width / 2;
    return countsBetween((left - start) / width - 1, (right - start) / width + 1).map((column) =>
      hexagonAround({ along: start + column * width, up: row * betweenRows }),
    );
  });
}

function hexagonAround({ along, up }: WallPoint): WallPoint[] {
  const reach = (TILE_SIZES.hexagon.width - JOINT) / Math.sqrt(3);
  return Array.from({ length: 6 }, (_, corner) => {
    const angle = ((corner + 0.5) * Math.PI) / 3;
    return { along: along + Math.cos(angle) * reach, up: up + Math.sin(angle) * reach };
  });
}

function withJoint([left, right]: Range, [bottom, top]: Range): WallPoint[] {
  return rectangle([left + JOINT / 2, right - JOINT / 2], [bottom + JOINT / 2, top - JOINT / 2]);
}

function countsBetween(from: number, to: number): number[] {
  const first = Math.floor(from);
  return Array.from({ length: Math.ceil(to) - first }, (_, index) => first + index);
}
