import { drawMany } from "./chance.ts";
import { mix } from "./mix.ts";
import { valueAt } from "./strips.ts";
import type { Strip } from "./strips.ts";

type Tufts = { tops: Strip; indexes: Int32Array };
type Bed = { count: number; seed: number };

const REACH = 0.85;
const STRAY = 0.9;
const SHORTEST = 0.65;
const LINES_IN_REACH = [-1, 0, 1];

export function plantTufts({ count, seed }: Bed, pixels: number): (row: number) => Tufts {
  const total = count * count;
  const strays = {
    across: Float64Array.from(drawMany(total, seed), (chance) => (chance - 0.5) * STRAY + 0.5),
    down: Float64Array.from(drawMany(total, seed + 1), (chance) => (chance - 0.5) * STRAY + 0.5),
  };
  const lengths = Float64Array.from(drawMany(total, seed + 2), (chance) => mix(SHORTEST, 1, chance));
  const tufts = { tops: new Float64Array(pixels), indexes: new Int32Array(pixels) };
  const tuftsPerPixel = count / pixels;

  function plantTuft(index: number, column: number, fromRow: number): void {
    const middle = column + valueAt(strays.across, index);
    const halfWidth = Math.sqrt(REACH * REACH - fromRow * fromRow);
    const last = Math.floor((middle + halfWidth) / tuftsPerPixel - 0.5);
    for (let pixel = Math.ceil((middle - halfWidth) / tuftsPerPixel - 0.5); pixel <= last; pixel++) {
      const fromMiddle = (pixel + 0.5) * tuftsPerPixel - middle;
      const share = 1 - (fromMiddle * fromMiddle + fromRow * fromRow) / (REACH * REACH);
      const top = share * valueAt(lengths, index);
      const at = (pixel + pixels) % pixels;
      if (top > valueAt(tufts.tops, at)) {
        tufts.tops[at] = top;
        tufts.indexes[at] = index;
      }
    }
  }

  return (row) => {
    const place = (row + 0.5) * tuftsPerPixel;
    tufts.tops.fill(0);
    for (const line of LINES_IN_REACH.map((step) => Math.floor(place) + step)) {
      const first = ((line + count) % count) * count;
      for (let column = 0; column < count; column++) {
        const fromRow = place - line - valueAt(strays.down, first + column);
        if (Math.abs(fromRow) < REACH) {
          plantTuft(first + column, column, fromRow);
        }
      }
    }
    return tufts;
  };
}
