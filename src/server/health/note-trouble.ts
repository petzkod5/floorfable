import { explainTrouble } from "./explain-trouble.ts";

const WORDS = {
  database: { failing: "The database can't be used.", well: "The database can be used again." },
  settings: { failing: "The settings in the database are damaged.", well: "The settings are in order again." },
  storage: { failing: "The storage for pictures can't be used.", well: "The storage for pictures can be used again." },
  worker: { failing: "Plans aren't read at the moment.", well: "Plans are read again." },
};

const knownCauses = new Map<string, Set<string>>();

export function noteTrouble(part: keyof typeof WORDS, error: unknown): void {
  const { cause, reason } = explainTrouble(error);
  const causes = knownCauses.get(part) ?? new Set();
  if (!causes.has(cause)) {
    knownCauses.set(part, causes.add(cause));
    console.error(`${WORDS[part].failing} ${reason}`);
  }
}

export function noteWell(part: keyof typeof WORDS): void {
  if (knownCauses.delete(part)) {
    console.info(WORDS[part].well);
  }
}
