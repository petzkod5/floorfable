import type { Changes } from "./changes.ts";
import { SPOTS } from "./chart.ts";
import type { Chart, Triple } from "./chart.ts";
import type { EarlierHome } from "./earlier-home.ts";
import type { Point } from "./find-points.ts";
import { NOT_THERE } from "./same-surfaces.ts";
import { spotsOf } from "./smooth.ts";
import { RAYS } from "./spread-rays.ts";

export class KeptSights {
  private readonly home: EarlierHome;
  private readonly changes: Changes;
  private readonly spotsNow = Uint16Array.from({ length: SPOTS }, (_, spot) => spot);
  private asked = 0;
  private known = 0;

  constructor(home: EarlierHome, charts: (Chart | null)[]) {
    this.home = home;
    this.changes = home.changesWith(charts);
    for (const [surface, chart] of charts.entries()) {
      const before = chart && home.chartBefore(surface, chart);
      const spots = before ? spotsOf(chart) : [];
      for (const [index, spot] of before ? spotsOf(before).entries() : []) {
        this.spotsNow[spot] = spots[index] ?? 0;
      }
    }
  }

  get shareLost(): number {
    return 1 - this.known / Math.max(1, this.asked);
  }

  seenFrom(point: Point): Uint16Array | null {
    const row = this.home.rowBefore(point);
    this.asked += RAYS;
    return row === NOT_THERE ? null : this.home.traced.seen.subarray(row * RAYS, (row + 1) * RAYS);
  }

  spotNow(at: Triple, toward: Triple, before: number): number | null {
    if (!this.changes.isClear(at, toward)) {
      return null;
    }
    this.known += 1;
    return this.spotsNow[before] ?? 0;
  }
}
