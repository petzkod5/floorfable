import { withoutBuiltOver } from "./built-over.ts";
import { dot, FIRST_SKY, SPOTS } from "./chart.ts";
import type { Chart, Triple } from "./chart.ts";
import { besidePoint } from "./find-points.ts";
import type { Point, Points } from "./find-points.ts";
import { firstPointOf, HomeRays } from "./home-rays.ts";
import type { Share, Traced } from "./home-rays.ts";
import { HomeTracer } from "./home-tracer.ts";
import { addLampSheet } from "./lamp-sheet.ts";
import type { HomeShape, KnownHome } from "./messages.ts";
import { fillGaps, smoothLight, spotsOf } from "./smooth.ts";
import { RAYS } from "./spread-rays.ts";
import { unpackPoints } from "./traced-home.ts";
import type { TracedHome } from "./traced-home.ts";

export type Sun = { toward: Triple; color: Triple };
type Daylit = { sky: Float32Array; sun: Sun; lamps: Triple; colors: Float32Array; glows: Float32Array };
type Home = HomeShape & { parts: number; traced?: TracedHome | null; before?: KnownHome | null };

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
  readonly traced: TracedHome;
  private readonly tracer: HomeTracer;
  private readonly points: Points;
  private rays: HomeRays | null = null;
  private waitingFor = new Set<number>();
  private parts: number;
  private inView: Point[] | null = null;
  private sunlit = { toward: "", shares: new Float32Array(0) };

  constructor({ parts, traced, before = null, ...home }: Home) {
    this.tracer = new HomeTracer(home);
    this.parts = parts;
    if (traced) {
      this.traced = traced;
    } else {
      this.rays = new HomeRays(home, this.tracer, before);
      this.traced = this.rays.untraced;
      this.waitingFor = new Set(Array.from({ length: parts }, (_, part) => part));
    }
    this.points = unpackPoints(this.traced);
  }

  get isComplete(): boolean {
    return this.waitingFor.size === 0;
  }

  get needsHelp(): boolean {
    return this.rays?.isMostlyNew === true;
  }

  workAlone(): void {
    this.parts = 1;
    this.waitingFor = new Set([0]);
  }

  trace(part: number): Traced | null {
    const traced = this.rays?.trace(this.shareOf(part)) ?? null;
    this.rays = null;
    if (traced) {
      this.take(part, traced);
    }
    return traced;
  }

  take(part: number, { seen, lamplit, lampSheet }: Traced): void {
    const first = firstPointOf(this.shareOf(part), this.points.list.length);
    this.traced.seen.set(seen, first * RAYS);
    this.traced.lamplit.set(lamplit, first);
    if (this.traced.lampSheet.length === 0) {
      this.traced.lampSheet = new Uint16Array(lampSheet);
    } else {
      addLampSheet(this.traced.lampSheet, lampSheet);
    }
    this.waitingFor.delete(part);
  }

  private shareOf(part: number): Share {
    return { part, parts: this.parts };
  }

  light(day: Daylit): Float32Array<ArrayBuffer> {
    const { points } = this;
    const { charts, seen } = this.traced;
    const arriving = new Float32Array(SPOTS * 4);
    const leaving = new Float32Array(SPOTS * 3);
    leaving.set(day.sky, FIRST_SKY * 3);
    const sunlit = this.sunOnPoints(day.sun.toward);
    for (let bounce = 0; bounce < BOUNCES; bounce++) {
      sendOut({ points: points.list, sunlit, day }, arriving, leaving);
      this.collect(leaving, arriving, bounce < BOUNCES - 1 ? day.lamps : NO_LAMPS);
    }
    const smoothed = smoothLight(arriving, points);
    this.inView ??= withoutBuiltOver(points.list, seen);
    fillGaps(
      smoothed,
      charts.filter((chart) => chart !== null),
      this.inView,
    );
    return finish(smoothed, charts, day.glows);
  }

  private collect(leaving: Float32Array, arriving: Float32Array, lamps: Triple): void {
    const { points } = this;
    const { seen, lamplit } = this.traced;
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
