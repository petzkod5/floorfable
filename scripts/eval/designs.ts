import { mkdir, writeFile } from "node:fs/promises";

import { designOrderSchema } from "../../src/lib/design/design.ts";
import type { DesignOrder } from "../../src/lib/design/design.ts";
import { makeDesign } from "../../src/server/worker/design/make-design.ts";
import type { MadeDesign } from "../../src/server/worker/design/make-design.ts";
import { openHome } from "../../src/server/worker/design/open-home.ts";
import { HOMES, PROFILES } from "./design-cases.ts";
import { readDesignOptions } from "./design-options.ts";
import { printDesigns } from "./design-report.ts";
import type { DesignResult } from "./design-report.ts";
import { Purse } from "./purse.ts";

type Case = { home: string; profile: string; trial: number };
type Measured = Omit<DesignResult, "home" | "profile" | "dollars" | "seconds">;

const OUTPUT_FOLDER = ".cache/eval";
const NOTHING = { firstTry: 0, rooms: 0, budget: 0, pieces: 0 };

const { homes, profiles, trials, spendingLimit } = readDesignOptions();
const purse = new Purse(spendingLimit);
const results: DesignResult[] = [];
const cases = homes.flatMap((home) =>
  profiles.flatMap((profile) => Array.from({ length: trials }, (_, index) => ({ home, profile, trial: index + 1 }))),
);

await mkdir(OUTPUT_FOLDER, { recursive: true });
await designNext();
printDesigns(results);
const skipped = cases.length > 0 ? `. Skipped ${cases.length} designs at the $${spendingLimit} limit.` : "";
console.info(`\nSpent about $${purse.spent.toFixed(3)}${skipped}`);

async function designNext(): Promise<void> {
  const next = purse.isEmpty ? undefined : cases.shift();
  if (next) {
    results.push(await designOne(next));
    await designNext();
  }
}

async function designOne({ home, profile, trial }: Case): Promise<DesignResult> {
  const started = Date.now();
  const spentBefore = purse.spent;
  const measured = await measure({ home, profile, trial });
  return {
    home,
    profile,
    ...measured,
    dollars: purse.spent - spentBefore,
    seconds: (Date.now() - started) / 1000,
  };
}

async function measure({ home, profile, trial }: Case): Promise<Measured> {
  const asked = { floors: HOMES.get(home), taste: PROFILES.get(profile), room: null, startOver: false };
  const order = designOrderSchema.parse(asked);
  try {
    const made = await makeDesign(order, purse.designer);
    await writeFile(`${OUTPUT_FOLDER}/design-${home}-${profile}-${trial}.json`, JSON.stringify(made.design));
    return { ...compare(order, made), problem: null };
  } catch (error) {
    return { ...NOTHING, problem: error instanceof Error ? error.message : String(error) };
  }
}

function compare(order: DesignOrder, { design, firstTry }: MadeDesign): Omit<Measured, "problem"> {
  const furnished = new Set(design.pieces.map(({ storey, room }) => `${storey} ${room}`));
  return {
    firstTry: firstTry.placed / Math.max(1, firstTry.asked),
    rooms: furnished.size / openHome(order).rooms.length,
    budget: design.total / (order.taste.budget?.amount ?? design.total),
    pieces: design.pieces.length,
  };
}
