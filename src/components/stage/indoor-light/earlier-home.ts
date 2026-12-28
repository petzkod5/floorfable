import { itemAt } from "../../../lib/item-at.ts";
import { Changes } from "./changes.ts";
import type { ChangedPart } from "./changes.ts";
import { isSamePlace, SPOTS, spotIn } from "./chart.ts";
import type { Chart, Triple } from "./chart.ts";
import type { Point, Spot } from "./find-points.ts";
import type { Shapes } from "./home-tracer.ts";
import type { KnownHome } from "./messages.ts";
import { NOT_THERE, sameSurfaces } from "./same-surfaces.ts";
import { unpackPoints } from "./traced-home.ts";
import type { TracedHome } from "./traced-home.ts";

export class EarlierHome {
  readonly traced: TracedHome;
  readonly changes: Changes;
  private readonly changed: ChangedPart[];
  private readonly shapes: Shapes;
  private readonly surfacesBefore: Int32Array;
  private readonly surfacesNow: Int32Array;
  private readonly points: Point[];
  private readonly rows = new Int32Array(SPOTS).fill(NOT_THERE);

  constructor({ shape, traced }: KnownHome, shapes: Shapes) {
    this.traced = traced;
    this.shapes = shapes;
    this.surfacesBefore = sameSurfaces(shape, shapes);
    this.surfacesNow = new Int32Array(shape.surfaces.length).fill(NOT_THERE);
    for (const [now, before] of this.surfacesBefore.entries()) {
      this.surfacesNow[before] = now;
    }
    this.changed = [
      { shapes: shape, isChanged: (before) => this.surfaceNow(before) === NOT_THERE },
      { shapes, isChanged: (now) => this.surfaceBefore(now) === NOT_THERE },
    ];
    this.changes = new Changes(this.changed);
    this.points = unpackPoints(traced).list;
    for (const [row, { spot }] of this.points.entries()) {
      this.rows[spot] = row;
    }
  }

  surfaceBefore(now: number): number {
    return this.surfacesBefore[now] ?? NOT_THERE;
  }

  surfaceNow(before: number): number {
    return this.surfacesNow[before] ?? NOT_THERE;
  }

  chartBefore(surface: number, chart: Chart): Chart | null {
    const before = this.traced.charts[this.surfaceBefore(surface)];
    return before?.columns === chart.columns && before.rows === chart.rows ? before : null;
  }

  spotBefore({ spot, chart, surface }: Spot): number {
    const before = this.chartBefore(surface, chart);
    return before ? spot - spotIn(chart, 0, 0) + spotIn(before, 0, 0) : NOT_THERE;
  }

  placeBefore(spot: Spot): Triple | null {
    return this.points[this.rowOf(spot)]?.at ?? null;
  }

  rowBefore(point: Point): number {
    const before = this.placeBefore(point);
    return before && isSamePlace(before, point.at) ? this.rowOf(point) : NOT_THERE;
  }

  changesWith(charts: (Chart | null)[]): Changes {
    const isChanged = (surface: number): boolean => {
      const chart = itemAt(charts, surface);
      return chart ? !this.chartBefore(surface, chart) : Boolean(this.traced.charts[this.surfaceBefore(surface)]);
    };
    return new Changes([...this.changed, { shapes: this.shapes, isChanged }]);
  }

  private rowOf(spot: Spot): number {
    return this.rows[this.spotBefore(spot)] ?? NOT_THERE;
  }
}
