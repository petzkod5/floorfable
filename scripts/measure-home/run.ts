import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { z } from "zod";

import { requireSetting } from "../../src/server/env.ts";
import { becomeFirstAdmin } from "../try-compose/first-admin.ts";
import { imitateServices } from "../try-compose/imitated-services.ts";
import { furnishHome } from "./furnished-home.ts";
import { describe, rateOf, summarize } from "./summary.ts";
import { watchHome } from "./watch-home.ts";
import type { Viewpoint } from "./watch-home.ts";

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
    chrome: { type: "string" },
    out: { type: "string" },
    runs: { type: "string", default: "5" },
    settle: { type: "string", default: "45" },
    seconds: { type: "string", default: "14" },
    block: { type: "string", multiple: true, default: [] },
  },
});
const { products: list, chrome: program, out } = values;
if (list === undefined || program === undefined || out === undefined) {
  throw new Error("Say which --products to furnish with, where --chrome is, and the folder to write --out to.");
}
const ids = z.array(z.string()).parse(JSON.parse(await readFile(list, "utf8")));
await mkdir(out, { recursive: true });
const imitated = await imitateServices();
try {
  await measureAll(program, out);
} finally {
  imitated.close();
}

async function measureAll(chrome: string, folder: string): Promise<void> {
  const visitor = await becomeFirstAdmin();
  const homeId = await furnishHome(visitor, ids);
  const visit = {
    program: chrome,
    window: WINDOW,
    address: requireSetting("BETTER_AUTH_URL"),
    cookie: visitor["cookie"] ?? "",
    homeId,
    settleMs: Number(values.settle) * A_SECOND,
    measureMs: Number(values.seconds) * A_SECOND,
    blocked: values.block,
  };
  const cases = VIEWPOINTS.flatMap((viewpoint) => QUALITIES.map((quality) => ({ viewpoint, quality })));
  const runs = Array.from({ length: Number(values.runs) }, () => cases).flat();
  const seen = await Array.fromAsync(runs, async ({ viewpoint, quality }) => {
    const name = `${viewpoint.name}-${quality}`;
    const result = await watchHome({ ...visit, viewpoint, quality, picture: path.join(folder, `${name}.png`) });
    console.info(`${name}: ${rateOf(result.gaps).toFixed(1)} frames a second`);
    return { name, ...result };
  });
  await writeFile(path.join(folder, "runs.json"), JSON.stringify(seen));
  for (const [name, results] of Map.groupBy(seen, (result) => result.name)) {
    console.info(`${name}, ${results[0]?.graphics}: ${describe(summarize(results))}`);
  }
}
