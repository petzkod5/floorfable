import { parseArgs } from "node:util";

import { HOMES, PROFILES } from "./design-cases.ts";

type DesignOptions = { homes: string[]; profiles: string[]; trials: number; spendingLimit: number };

export function readDesignOptions(): DesignOptions {
  const { values } = parseArgs({
    options: {
      homes: { type: "string", default: [...HOMES.keys()].join(",") },
      profiles: { type: "string", default: [...PROFILES.keys()].join(",") },
      trials: { type: "string", default: "1" },
      "max-usd": { type: "string", default: "2" },
    },
  });
  const trials = Number(values.trials);
  const spendingLimit = Number(values["max-usd"]);
  if (!(spendingLimit > 0) || !(trials > 0)) {
    throw new RangeError("--max-usd and --trials must be above zero");
  }
  return {
    homes: chooseFrom(values.homes, HOMES),
    profiles: chooseFrom(values.profiles, PROFILES),
    trials,
    spendingLimit,
  };
}

function chooseFrom(names: string, known: Map<string, unknown>): string[] {
  const chosen = names.split(",");
  const unknown = chosen.filter((name) => !known.has(name));
  if (unknown.length > 0) {
    throw new Error(`No such case: ${unknown.join(", ")}`);
  }
  return chosen;
}
