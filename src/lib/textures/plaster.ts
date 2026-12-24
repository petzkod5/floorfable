import { createCloud, createNoise, rampBetween, weave } from "./noise.ts";
import { blend, paintFrom } from "./paint.ts";
import type { Pattern } from "./paint.ts";

const PALE = paintFrom("#f6f5f2");
const DEEP = paintFrom("#dcdad5");

export function createPlaster(): Pattern {
  const sweep = createCloud({ columns: 9, rows: 11, seed: 131 }, { octaves: 4, fade: 0.6 });
  const stipple = weave(
    createCloud({ columns: 120, rows: 120, seed: 141 }, { octaves: 2, fade: 0.5 }),
    createCloud({ columns: 83, rows: 83, seed: 143 }, { octaves: 2, fade: 0.5 }),
  );
  const grit = createNoise({ columns: 480, rows: 480, seed: 151 });

  return (x, y) => {
    const swept = sweep(x, y);
    const grain = grit(x, y);
    const raised = rampBetween(-0.35, 0.3, stipple(x, y) + swept * 0.4);
    return {
      paint: blend(DEEP, PALE, 0.35 + raised * 0.3 + swept * 0.18 + grain * 0.06),
      height: raised * 0.0004 + swept * 0.0015 + grain * 0.00002,
    };
  };
}
