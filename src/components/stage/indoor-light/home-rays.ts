import { EarlierHome } from "./earlier-home.ts";
import { EarlierLamps } from "./earlier-lamps.ts";
import type { Point } from "./find-points.ts";
import { gatherSeen } from "./gather.ts";
import type { HomeTracer } from "./home-tracer.ts";
import { KeptSights } from "./kept-sights.ts";
import { LampReach, packReaches, unpackReaches } from "./lamp-reach.ts";
import { traceLampSheet } from "./lamp-sheet.ts";
import { lampsOnPoint } from "./lamps-on-points.ts";
import type { HomeShape, KnownHome } from "./messages.ts";
import { findPlaces } from "./places.ts";
import type { Places } from "./places.ts";
import { RAYS } from "./spread-rays.ts";
import { packPoints } from "./traced-home.ts";
import type { TracedHome } from "./traced-home.ts";

export type Share = { part: number; parts: number };
export type Traced = Pick<TracedHome, "seen" | "lamplit" | "lampSheet">;
type Kept = { sights: KeptSights; lamps: EarlierLamps };

const ONE_POINT_IN = 32;
const MUCH = 0.0625;

export class HomeRays {
  private readonly tracer: HomeTracer;
  private readonly places: Places;
  private readonly lamps: LampReach[];
  private readonly kept: Kept | null;

  constructor({ lamps, ...shapes }: HomeShape, tracer: HomeTracer, before: KnownHome | null) {
    const earlier = before && new EarlierHome(before, shapes);
    const reaches = before ? unpackReaches(before.shape.lamps, before.traced.reaches) : [];
    const known = earlier && { reaches, changes: earlier.changes };
    this.tracer = tracer;
    this.places = findPlaces(shapes, tracer, earlier);
    this.lamps = lamps.map((lamp) => LampReach.trace(lamp, tracer, known));
    this.kept = earlier && {
      sights: new KeptSights(earlier, this.places.charts),
      lamps: new EarlierLamps(earlier, this.places.points.list, { before: reaches, now: this.lamps }),
    };
  }

  get untraced(): TracedHome {
    const { charts, points, views } = this.places;
    return {
      charts,
      ...packPoints(points),
      seen: new Uint16Array(points.list.length * RAYS),
      lamplit: new Float32Array(points.list.length),
      lampSheet: new Uint16Array(0),
      reaches: packReaches(this.lamps),
      views,
    };
  }

  get isMostlyNew(): boolean {
    this.sightsFrom(this.places.points.list.filter((_, index) => index % ONE_POINT_IN === 0));
    return !this.kept || this.kept.sights.shareLost > MUCH;
  }

  trace(share: Share): Traced {
    const { places, lamps, tracer, kept } = this;
    const { list } = places.points;
    const points = list.slice(firstPointOf(share, list.length), firstPointOf(nextTo(share), list.length));
    return {
      seen: this.sightsFrom(points),
      lamplit: Float32Array.from(points, (point) => kept?.lamps.lightOn(point) ?? lampsOnPoint(point, lamps, tracer)),
      lampSheet: traceLampSheet(places.charts, { lamps, tracer, earlier: kept?.lamps ?? null }, share),
    };
  }

  private sightsFrom(points: Point[]): Traced["seen"] {
    return gatherSeen(points, { charts: this.places.charts, tracer: this.tracer, kept: this.kept?.sights ?? null });
  }
}

export function firstPointOf({ part, parts }: Share, points: number): number {
  return Math.round((points * part) / parts);
}

function nextTo({ part, parts }: Share): Share {
  return { part: part + 1, parts };
}
