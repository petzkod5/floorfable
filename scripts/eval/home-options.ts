import { parseArgs } from "node:util";

import { WISHES } from "./home-cases.ts";

type HomeOptions = { wishes: string[]; spendingLimit: number };

export function readHomeOptions(): HomeOptions {
  const { values } = parseArgs({
    options: {
      wishes: { type: "string", default: [...WISHES.keys()].join(",") },
      "max-usd": { type: "string", default: "5" },
    },
  });
  const spendingLimit = Number(values["max-usd"]);
  if (!(spendingLimit > 0)) {
    throw new RangeError("--max-usd must be above zero");
  }
  const wishes = values.wishes.split(",");
  const unknown = wishes.filter((name) => !WISHES.has(name));
  if (unknown.length > 0) {
    throw new Error(`No such wish: ${unknown.join(", ")}`);
  }
  return { wishes, spendingLimit };
}
