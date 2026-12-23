import { createCloud, createNoise, rampBetween, weave } from "./noise.ts";
import { blend, paintFrom } from "./paint.ts";
import type { Pattern } from "./paint.ts";

const PALE = paintFrom("#bcbdb8");
const DEEP = paintFrom("#8d8f8c");
const PIT = paintFrom("#5d5e5b");

export function createConcrete(): Pattern {
  const stain = weave(
    createCloud({ columns: 6, rows: 6, seed: 71 }, { octaves: 6, fade: 0.7 }),
    createCloud({ columns: 4, rows: 4, seed: 76 }, { octaves: 6, fade: 0.7 }),
  );
  const sweep = createCloud({ columns: 5, rows: 26, seed: 81 }, { octaves: 3, fade: 0.5 });
  const pit = weave(
    createNoise({ columns: 150, rows: 150, seed: 91 }),
    createNoise({ columns: 90, rows: 90, seed: 94 }),
  );
  const pitted = createNoise({ columns: 9, rows: 9, seed: 92 });
  const sand = createNoise({ columns: 480, rows: 480, seed: 93 });

  return (x, y) => {
    const pits = rampBetween(0.72, 0.88, pit(x, y) + pitted(x, y) * 0.15);
    const stained = stain(x, y);
    const swept = sweep(x, y);
    const grain = sand(x, y);
    const depth = 0.45 + stained * 0.75 + swept * 0.2 + grain * 0.12;
    return {
      paint: blend(blend(PALE, DEEP, depth), PIT, pits * 0.7),
      height: (swept + stained) * 0.0012 + grain * 0.00008 - pits * 0.0012,
    };
  };
}
