import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { z } from "zod";

import { requireSetting } from "../../src/server/env.ts";
import { becomeFirstAdmin } from "../try-compose/first-admin.ts";
import { imitateServices } from "../try-compose/imitated-services.ts";
import { deleteHome, saveHome, withCabinets, withProducts } from "./furnished-home.ts";
import type { Key } from "./keys.ts";
import { MOST_CABINETS } from "./place-cabinets.ts";
import { describe, describeLight, rateOf, summarize } from "./summary.ts";
import type { Visit } from "./visit-home.ts";
import { watchHome } from "./watch-home.ts";
import { BEFORE_THE_CABINET, watchLight } from "./watch-light.ts";
import type { LightTimes } from "./watch-light.ts";

type InUntouchedHome = (look: (visit: ReturnType<typeof visitTo>) => Promise<LightTimes>) => Promise<LightTimes>;
type Viewpoint = { name: string; view: object; hold: Key };

const A_SECOND = 1000;
const WINDOW = { width: 1920, height: 1080 };
const QUALITIES = ["low", "high"];
const IN_THE_CORNER = { storey: 0, x: 8.6, y: 0, z: 4.9, heading: 1.05 };
const VIEWPOINTS: Viewpoint[] = [
  {
    name: "walk",
    view: { mode: "walk", storey: 0, place: IN_THE_CORNER },
    hold: { code: "ArrowRight", key: "ArrowRight" },
  },
  { name: "above", view: { mode: "model", storey: 0, place: null }, hold: { code: "KeyL", key: "l" } },
];

const { values } = parseArgs({
  options: {
    products: { type: "string" },
    cabinets: { type: "string" },
    chrome: { type: "string" },
    out: { type: "string" },
    runs: { type: "string", default: "5" },
    settle: { type: "string", default: "45" },
    seconds: { type: "string", default: "14" },
    block: { type: "string", multiple: true, default: [] },
  },
});
const { products: list, chrome: program, out: folder } = values;
const cabinets =
  values.cabinets === undefined ? null : z.coerce.number().int().min(0).max(MOST_CABINETS).parse(values.cabinets);
if ((list === undefined) === (cabinets === null) || program === undefined || folder === undefined) {
  throw new Error(
    "Say which --products or how many --cabinets to furnish with, where --chrome is, and the folder to write --out to.",
  );
}
await mkdir(folder, { recursive: true });
const imitated = await imitateServices();
try {
  const visitor = await becomeFirstAdmin();
  const furnished = list === undefined ? withCabinets(cabinets ?? 0) : await withProducts(visitor, await readIds(list));
  const visit = visitTo(await saveHome(visitor, furnished), visitor["cookie"] ?? "", program);
  await measureFrames(visit, folder);
  if (cabinets !== null && cabinets > 0) {
    await measureLight(folder, async (look) => {
      const homeId = await saveHome(visitor, furnished);
      const times = await look({ ...visit, homeId });
      await deleteHome(visitor, homeId);
      return times;
    });
  }
} finally {
  imitated.close();
}

async function readIds(file: string): Promise<string[]> {
  return z.array(z.string()).parse(JSON.parse(await readFile(file, "utf8")));
}

function visitTo(homeId: string, cookie: string, chrome: string): Omit<Visit, "view" | "quality" | "picture"> {
  return {
    program: chrome,
    window: WINDOW,
    address: requireSetting("BETTER_AUTH_URL"),
    cookie,
    homeId,
    settleMs: Number(values.settle) * A_SECOND,
    blocked: values.block,
  };
}

async function measureFrames(visit: ReturnType<typeof visitTo>, writeTo: string): Promise<void> {
  const cases = VIEWPOINTS.flatMap((viewpoint) => QUALITIES.map((quality) => ({ viewpoint, quality })));
  const runs = Array.from({ length: Number(values.runs) }, () => cases).flat();
  const measureMs = Number(values.seconds) * A_SECOND;
  const seen = await Array.fromAsync(runs, async ({ viewpoint: { name: from, view, hold }, quality }) => {
    const name = `${from}-${quality}`;
    const picture = path.join(writeTo, `${name}.png`);
    const result = await watchHome({ ...visit, view, quality, picture }, { hold, measureMs });
    console.info(`${name}: ${rateOf(result.gaps).toFixed(1)} frames a second`);
    return { name, ...result };
  });
  await writeFile(path.join(writeTo, "runs.json"), JSON.stringify(seen));
  for (const [name, results] of Map.groupBy(seen, (result) => result.name)) {
    console.info(`${name}, ${results[0]?.graphics}: ${describe(summarize(results))}`);
  }
}

async function measureLight(writeTo: string, inUntouchedHome: InUntouchedHome): Promise<void> {
  const picture = path.join(writeTo, "light.png");
  const runs = Array.from({ length: Number(values.runs) });
  const times = await Array.fromAsync(runs, async () =>
    inUntouchedHome(async (visit) => watchLight({ ...visit, view: BEFORE_THE_CABINET, quality: "high", picture })),
  );
  await writeFile(path.join(writeTo, "light.json"), JSON.stringify(times));
  console.info(describeLight(times));
}
