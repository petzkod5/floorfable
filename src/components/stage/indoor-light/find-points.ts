import { clamp } from "../../../lib/plan/geometry.ts";
import { along, ATLAS_SIZE, dot, isSamePlace, SPOTS, spotIn, unit } from "./chart.ts";
import type { Chart, Triple } from "./chart.ts";
import type { EarlierHome } from "./earlier-home.ts";
import type { HomeTracer } from "./home-tracer.ts";

export type Spot = { spot: number; chart: Chart; surface: number };
export type Point = Spot & { at: Triple };
export type Points = { list: Point[]; links: Links };
export type Links = { right: Uint8Array<ArrayBuffer>; below: Uint8Array<ArrayBuffer> };
type Sight = { tracer: HomeTracer; earlier: EarlierHome | null };

const OFF_THE_SURFACE = 0.01;
const OFF_THE_EDGE = 0.03;
const ONTO_THE_EDGE = 0.005 - OFF_THE_EDGE;
const STEPS_ASIDE = [0, 0.06, 0.12, 0.18, 0.24];

export function findPoints(charts: (Chart | null)[], sight: Sight): Points {
  const found: (Point | undefined)[] = [];
  for (const [surface, chart] of charts.entries()) {
    for (const [column, row] of chart ? placesIn(chart) : []) {
      const spot = chart && { spot: spotIn(chart, column, row), chart, surface };
      const at = spot && openPlace(spot, [column, row], sight);
      if (at) {
        found[spot.spot] = { ...spot, at };
      }
    }
  }
  const list = found.filter((point) => point !== undefined);
  return { list, links: linkNeighbours(list, found, sight.tracer) };
}

function placesIn({ columns, rows }: Chart): [number, number][] {
  return Array.from({ length: columns * rows }, (_, index) => [index % columns, Math.floor(index / columns)]);
}

function openPlace(spot: Spot, [column, row]: [number, number], sight: Sight): Triple | null {
  const { start, across, up, facing, columns, rows, stepAcross, stepUp } = spot.chart;
  const inward = { across: Math.sign((columns - 1) / 2 - column), up: Math.sign((rows - 1) / 2 - row) };
  const edge = along(along(start, across, offTheEdge(column, columns, stepAcross)), up, offTheEdge(row, rows, stepUp));
  for (const aside of [...STEPS_ASIDE, ONTO_THE_EDGE]) {
    for (const [sideways, upwards] of [
      [aside, 0],
      [0, aside],
      [aside, aside],
    ] as const) {
      const moved = along(along(edge, across, sideways * inward.across), up, upwards * inward.up);
      const at = along(moved, facing, OFF_THE_SURFACE);
      if (isOpen(at, spot, sight)) {
        return at;
      }
    }
  }
  return null;
}

export function besidePoint(chart: Chart, at: Triple, sideways: number, upwards: number): Triple {
  const { start, across, up, columns, rows, stepAcross, stepUp } = chart;
  const from: Triple = [at[0] - start[0], at[1] - start[1], at[2] - start[2]];
  const column = dot(from, across) / stepAcross;
  const row = dot(from, up) / stepUp;
  const aside = offTheEdge(column + sideways, columns, stepAcross) - offTheEdge(column, columns, stepAcross);
  const above = offTheEdge(row + upwards, rows, stepUp) - offTheEdge(row, rows, stepUp);
  return along(along(at, across, aside), up, above);
}

export function offTheEdge(index: number, count: number, step: number): number {
  return count > 1 ? clamp(index * step, OFF_THE_EDGE, (count - 1) * step - OFF_THE_EDGE) : 0;
}

function isOpen(at: Triple, spot: Spot, { tracer, earlier }: Sight): boolean {
  const { across, up, facing } = spot.chart;
  const aslant = along(along(facing, across, 0.7), up, 0.2);
  const looks = [unit(facing), unit(aslant), unit(along(along(facing, across, -0.6), up, -0.4))];
  const before = earlier?.placeBefore(spot);
  const wasOpen = Boolean(before && isSamePlace(before, at));
  const isUntouched = wasOpen && looks.every((toward) => earlier?.changes.isClear(at, toward) === true);
  return isUntouched || !looks.some((toward) => tracer.mayBeInside(at, toward));
}

function linkNeighbours(list: Point[], found: (Point | undefined)[], tracer: HomeTracer): Links {
  const links: Links = { right: new Uint8Array(SPOTS), below: new Uint8Array(SPOTS) };
  for (const point of list) {
    const column = point.spot - spotIn(point.chart, 0, 0);
    const isLastColumn = (column % ATLAS_SIZE) + 1 >= point.chart.columns;
    const isLastRow = Math.floor(column / ATLAS_SIZE) + 1 >= point.chart.rows;
    links.right[point.spot] = !isLastColumn && canSee(point, found[point.spot + 1], tracer) ? 1 : 0;
    links.below[point.spot] = !isLastRow && canSee(point, found[point.spot + ATLAS_SIZE], tracer) ? 1 : 0;
  }
  return links;
}

function canSee({ at }: Point, other: Point | undefined, tracer: HomeTracer): boolean {
  if (!other) {
    return false;
  }
  const between: Triple = [other.at[0] - at[0], other.at[1] - at[1], other.at[2] - at[2]];
  const distance = Math.hypot(...between);
  return distance < 1e-3 || tracer.isClear(at, unit(between), distance);
}
