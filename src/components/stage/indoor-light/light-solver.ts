import { withoutBuiltOver } from "./built-over.ts";
import { dot, FIRST_SKY, SPOTS } from "./chart.ts";
import type { Chart, PlacedLamp, Triple } from "./chart.ts";
import { besidePoint, findPoints } from "./find-points.ts";
import type { Point, Points } from "./find-points.ts";
import { gatherSeen, RAYS } from "./gather.ts";
import { HomeTracer } from "./home-tracer.ts";
import type { Shapes } from "./home-tracer.ts";
import { LampReach } from "./lamp-reach.ts";
import { addLampSheet, traceLampSheet } from "./lamp-sheet.ts";
import type { LampSheet } from "./lamp-sheet.ts";
import { lampsOnPoint } from "./lamps-on-points.ts";
import { layOutCharts } from "./lay-out-charts.ts";
import type { Outline } from "./lay-out-charts.ts";
import { litOutlines } from "./lit-outlines.ts";
import { fillGaps, smoothLight, spotsOf } from "./smooth.ts";

export type Sun = { toward: Triple; color: Triple };
export type Daylit = { sky: Float32Array; sun: Sun; lamps: Triple; colors: Float32Array; glows: Float32Array };
export type Traced = {
  seen: Uint16Array<ArrayBuffer>;
  lamplit: Float32Array<ArrayBuffer>;
  lampSheet: LampSheet;
};

const BOUNCES = 6;
const NO_LAMPS: Triple = [0, 0, 0];
const COLORS = [0, 1, 2] as const;
const SUN_SPOTS = [
  [-0.25, -0.25],
  [0.25, -0.25],
  [-0.25, 0.25],
  [0.25, 0.25],
] as const;

export class LightSolver {
  readonly charts: (Chart | null)[];
  lampSheet: LampSheet = new Uint16Array(0);
  private readonly tracer: HomeTracer;
  private readonly points: Points;
  private readonly seen: Uint16Array;
  private readonly lamps: LampReach[];
  private readonly lamplit: Float32Array;
  private inView: Point[] | null = null;
  private readonly waitingFor: Set<number>;
  private readonly parts: number;
  private sunlit = { toward: "", shares: new Float32Array(0) };

  constructor({ parts, lamps, ...shapes }: Shapes & { parts: number; lamps: PlacedLamp[] }) {
    this.tracer = new HomeTracer(shapes);
    const charts = chartsInRooms(shapes, this.tracer);
    this.points = findPoints(charts, this.tracer);
    const isMeasured = new Set(this.points.list.map(({ surface }) => surface));
    this.charts = charts.map((chart, surface) => (isMeasured.has(surface) ? chart : null));
    this.seen = new Uint16Array(this.points.list.length * RAYS);
    this.lamps = lamps.map((lamp) => new LampReach(lamp, this.tracer));
    this.lamplit = new Float32Array(this.points.list.length);
    this.parts = parts;
    this.waitingFor = new Set(Array.from({ length: parts }, (_, part) => part));
  }

  get isComplete(): boolean {
    return this.waitingFor.size === 0;
  }

  trace(part: number): Traced {
    const points = this.points.list.slice(this.firstOf(part), this.firstOf(part + 1));
    const traced = {
      seen: gatherSeen(points, this.charts, this.tracer),
      lamplit: Float32Array.from(points, (point) => lampsOnPoint(point, this.lamps, this.tracer)),
      lampSheet: traceLampSheet(this.charts, this.lamps, this.tracer, { part, parts: this.parts }),
    };
    this.take(part, traced);
    return traced;
  }

  take(part: number, { seen, lamplit, lampSheet }: Traced): void {
    this.seen.set(seen, this.firstOf(part) * RAYS);
    this.lamplit.set(lamplit, this.firstOf(part));
    this.addToSheet(lampSheet);
    this.waitingFor.delete(part);
  }

  private addToSheet(part: LampSheet): void {
    if (this.lampSheet.length === 0) {
      this.lampSheet = new Uint16Array(part);
    } else {
      addLampSheet(this.lampSheet, part);
    }
  }

  private firstOf(part: number): number {
    return Math.round((this.points.list.length * part) / this.parts);
  }

  light(day: Daylit): Float32Array<ArrayBuffer> {
    const { points, charts } = this;
    const arriving = new Float32Array(SPOTS * 4);
    const leaving = new Float32Array(SPOTS * 3);
    leaving.set(day.sky, FIRST_SKY * 3);
    const sunlit = this.sunOnPoints(day.sun.toward);
    for (let bounce = 0; bounce < BOUNCES; bounce++) {
      sendOut({ points: points.list, sunlit, day }, arriving, leaving);
      this.collect(leaving, arriving, bounce < BOUNCES - 1 ? day.lamps : NO_LAMPS);
    }
    const smoothed = smoothLight(arriving, points);
    this.inView ??= withoutBuiltOver(points.list, this.seen);
    fillGaps(
      smoothed,
      charts.filter((chart) => chart !== null),
      this.inView,
    );
    return finish(smoothed, charts, day.glows);
  }

  private collect(leaving: Float32Array, arriving: Float32Array, lamps: Triple): void {
    const { points, seen, lamplit } = this;
    for (const [index, { spot }] of points.list.entries()) {
      let [red, green, blue] = [0, 0, 0];
      for (let ray = index * RAYS; ray < (index + 1) * RAYS; ray++) {
        const from = (seen[ray] ?? 0) * 3;
        red += leaving[from] ?? 0;
        green += leaving[from + 1] ?? 0;
        blue += leaving[from + 2] ?? 0;
      }
      const share = lamplit[index] ?? 0;
      arriving[spot * 4] = (red * Math.PI) / RAYS + share * lamps[0];
      arriving[spot * 4 + 1] = (green * Math.PI) / RAYS + share * lamps[1];
      arriving[spot * 4 + 2] = (blue * Math.PI) / RAYS + share * lamps[2];
    }
  }

  private sunOnPoints(toward: Triple): Float32Array {
    const name = toward.join(" ");
    if (this.sunlit.toward !== name) {
      const shares = Float32Array.from(this.points.list, (point) => this.sunOn(point, toward));
      this.sunlit = { toward: name, shares };
    }
    return this.sunlit.shares;
  }

  private sunOn({ at, chart }: Point, toward: Triple): number {
    const facing = dot(chart.facing, toward);
    if (facing <= 0 || toward[1] <= 0) {
      return 0;
    }
    const clear = SUN_SPOTS.filter(([sideways, upwards]) =>
      this.tracer.isClear(besidePoint(chart, at, sideways, upwards), toward),
    );
    return (facing * clear.length) / SUN_SPOTS.length;
  }
}

function chartsInRooms({ corners, surfaceOf, surfaces }: Shapes, tracer: HomeTracer): (Chart | null)[] {
  const outlines = surfaces.map((surface): Outline => ({ surface, corners: [] }));
  for (const [triangle, surface] of surfaceOf.entries()) {
    for (let first = triangle * 9; first < triangle * 9 + 9; first += 3) {
      outlines[surface]?.corners.push([corners[first] ?? 0, corners[first + 1] ?? 0, corners[first + 2] ?? 0]);
    }
  }
  const lit = litOutlines(outlines, tracer);
  const charts = layOutCharts(lit.filter((outline) => outline !== null)).values();
  return lit.map((outline) => outline && (charts.next().value ?? null));
}

type Sources = { points: Point[]; sunlit: Float32Array; day: Daylit };

function sendOut(sources: Sources, arriving: Float32Array, leaving: Float32Array): void {
  const { points, sunlit, day } = sources;
  for (const [index, { spot, surface }] of points.entries()) {
    const chart = surface * 3;
    const share = sunlit[index] ?? 0;
    for (const color of COLORS) {
      const light = (arriving[spot * 4 + color] ?? 0) + share * day.sun.color[color];
      leaving[spot * 3 + color] =
        (day.colors[chart + color] ?? 0) * (light / Math.PI + (day.glows[chart + color] ?? 0));
    }
  }
}

function finish(light: Float32Array, charts: (Chart | null)[], glows: Float32Array): Float32Array<ArrayBuffer> {
  const finished = new Float32Array(light);
  for (const [index, chart] of charts.entries()) {
    for (const spot of chart ? spotsOf(chart) : []) {
      for (const color of COLORS) {
        finished[spot * 4 + color] = (light[spot * 4 + color] ?? 0) + (glows[index * 3 + color] ?? 0) * Math.PI;
      }
      finished[spot * 4 + 3] = 1;
    }
  }
  return finished;
}
