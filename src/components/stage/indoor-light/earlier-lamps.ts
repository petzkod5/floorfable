import type { Box } from "./changes.ts";
import { along, dot } from "./chart.ts";
import type { Chart, PlacedLamp, Triple } from "./chart.ts";
import type { EarlierHome } from "./earlier-home.ts";
import type { Point, Spot } from "./find-points.ts";
import { reachOf } from "./lamp-reach.ts";
import type { LampReach } from "./lamp-reach.ts";
import { dotsAround, DOTS_PER_SPOT, firstDotOf, LAMP_SHEET_SIZE } from "./lamp-sheet.ts";
import type { LampSheet } from "./lamp-sheet.ts";
import { FAINTEST, fadedBy, RAYS_END_WITHIN, raysToward, unblocked } from "./lamps-on-points.ts";
import type { Place } from "./lamps-on-points.ts";
import { NOT_THERE } from "./same-surfaces.ts";

type Lamps = { before: LampReach[]; now: LampReach[] };
type Lamp = { before: LampReach | null; now: LampReach | null; hasSameReach: boolean };

const AROUND_THE_PLACES = 0.05;
const AXES = [0, 1, 2] as const;

export class EarlierLamps {
  private readonly home: EarlierHome;
  private readonly lamps: Lamp[];
  private readonly pointsOn: Map<Chart, Point[]>;
  private readonly nearby = new Map<Chart, Lamp[]>();

  constructor(home: EarlierHome, points: Point[], { before, now }: Lamps) {
    this.home = home;
    this.pointsOn = Map.groupBy(points, ({ chart }) => chart);
    const gone = new Set(before);
    const lamps = now.map((reach) => {
      const same = reachOf(reach.lamp, [...gone]);
      if (same) {
        gone.delete(same);
      }
      return { before: same, now: reach, hasSameReach: same?.isLike(reach) === true };
    });
    this.lamps = [...lamps, ...[...gone].map((reach) => ({ before: reach, now: null, hasSameReach: false }))];
  }

  lightOn(point: Point): number | null {
    const row = this.home.rowBefore(point);
    return row !== NOT_THERE && this.shineAsBefore(point) ? (this.home.traced.lamplit[row] ?? 0) : null;
  }

  copyDots(spot: Spot, sheet: LampSheet): boolean {
    const before = this.home.spotBefore(spot);
    if (before === NOT_THERE || !this.shineAsBeforeAround(spot)) {
      return false;
    }
    for (let row = 0; row < DOTS_PER_SPOT; row++) {
      const from = firstDotOf(before) + row * LAMP_SHEET_SIZE;
      const dots = this.home.traced.lampSheet.subarray(from, from + DOTS_PER_SPOT);
      sheet.set(dots, firstDotOf(spot.spot) + row * LAMP_SHEET_SIZE);
    }
    return true;
  }

  private shineAsBeforeAround({ spot, chart }: Spot): boolean {
    return this.near(chart).length === 0 || dotsAround(chart, spot).every((place) => this.shineAsBefore(place));
  }

  private shineAsBefore(place: Place): boolean {
    return this.near(place.chart).every(({ before, now, hasSameReach }) => {
      const light = now ? unblocked(place, now) : 0;
      const isAsBright = hasSameReach || light === (before ? unblocked(place, before) : 0);
      return isAsBright && (light === 0 || !now || this.isWayClear(place, now));
    });
  }

  private isWayClear(place: Place, lamp: LampReach): boolean {
    return raysToward(place, lamp).every(({ toward, distance }) =>
      this.home.changes.isClear(place.at, toward, distance),
    );
  }

  private near(chart: Chart): Lamp[] {
    const known = this.nearby.get(chart);
    if (known) {
      return known;
    }
    const points = this.pointsOn.get(chart) ?? [];
    const box = boxAround([...cornersOf(chart), ...points.map(({ at }) => at)]);
    const near = this.lamps.filter((lamp) => this.mayDiffer(lamp, chart, box));
    this.nearby.set(chart, near);
    return near;
  }

  private mayDiffer({ before, now, hasSameReach }: Lamp, chart: Chart, box: Box): boolean {
    const lamp = now?.lamp ?? before?.lamp;
    return (
      lamp !== undefined &&
      mayLight(lamp, chart, box) &&
      !(hasSameReach && this.home.changes.isApartFrom(boxWith(box, lamp)))
    );
  }
}

function mayLight({ at, strength }: PlacedLamp, { facing, start }: Chart, { low, high }: Box): boolean {
  const apart = AXES.map((axis) => Math.max(low[axis] - at[axis], at[axis] - high[axis], 0));
  return dot(facing, at) > dot(facing, start) && strength * fadedBy(Math.hypot(...apart)) >= FAINTEST;
}

function cornersOf({ start, across, up, columns, rows, stepAcross, stepUp }: Chart): Triple[] {
  const beside = along(start, across, (columns - 1) * stepAcross);
  return [start, beside].flatMap((corner) => [corner, along(corner, up, (rows - 1) * stepUp)]);
}

function boxAround(places: Triple[]): Box {
  const low = (axis: 0 | 1 | 2): number => Math.min(...places.map((place) => place[axis])) - AROUND_THE_PLACES;
  const high = (axis: 0 | 1 | 2): number => Math.max(...places.map((place) => place[axis])) + AROUND_THE_PLACES;
  return { low: [low(0), low(1), low(2)], high: [high(0), high(1), high(2)] };
}

function boxWith({ low, high }: Box, { at: [x, y, z], radius }: PlacedLamp): Box {
  const reach = radius * RAYS_END_WITHIN + AROUND_THE_PLACES;
  return {
    low: [Math.min(low[0], x - reach), Math.min(low[1], y - reach), Math.min(low[2], z - reach)],
    high: [Math.max(high[0], x + reach), Math.max(high[1], y + reach), Math.max(high[2], z + reach)],
  };
}
