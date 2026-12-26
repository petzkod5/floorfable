import type { Rule } from "./rules.ts";

const EXTRAS = /\s(?:with|in|for|by|and|plus|w\/|[-–—+&|,:])\s|[|,+:]/u;

export function firstMatch<Slug extends string>(texts: readonly string[], rules: readonly Rule<Slug>[]): Slug | null {
  for (const text of texts) {
    for (const part of partsOf(text.toLowerCase())) {
      const slug = matchName(tidy(part), rules);
      if (slug !== null) {
        return slug;
      }
    }
  }
  return null;
}

export function partsOf(name: string): string[] {
  const [main = ""] = name.split(/\sfor\s/iu);
  return main
    .replaceAll("_", " ")
    .split(EXTRAS)
    .filter((part) => part.trim().length > 0);
}

function matchName<Slug extends string>(name: string, rules: readonly Rule<Slug>[]): Slug | null {
  let best: { slug: Slug | null; end: number } = { slug: null, end: -1 };
  for (const { slug, pattern } of rules) {
    const end = lastEnd(name, pattern);
    if (end > best.end) {
      best = { slug, end };
    }
  }
  return best.slug;
}

function lastEnd(name: string, pattern: RegExp): number {
  const last = [...name.matchAll(pattern)].at(-1);
  return last ? last.index + last[0].length : -1;
}

function tidy(text: string): string {
  return text
    .replaceAll(/[_\-–—/&()]+/gu, " ")
    .replaceAll(/\s+/gu, " ")
    .trim();
}
