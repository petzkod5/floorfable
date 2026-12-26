import type { Mounting } from "../contract.ts";
import type { Classifiable } from "./classify.ts";
import { firstMatch } from "./match-name.ts";
import type { Rule } from "./rules.ts";

const LAMP_RULES: readonly Rule<Mounting>[] = [
  { slug: "floor", pattern: /\b(?:floor (?:lamps?|lights?)|torchieres?|standing lamps?|arc lamps?)\b/gu },
  { slug: "tabletop", pattern: /\b(?:(?:table|desk|bedside|buffet|task|tabletop) (?:lamps?|lights?))\b/gu },
  {
    slug: "wall",
    pattern: /\b(?:sconces?|wall (?:mount(?:ed)? )?(?:lamps?|lights?|lighting)|picture lights?|vanity lights?)\b/gu,
  },
  {
    slug: "ceiling",
    pattern: /\b(?:chandeliers?|pendants?|ceiling|(?:semi )?flush ?mounts?|hanging (?:lamps?|lights?))\b/gu,
  },
  { slug: "wall", pattern: /\bwall mount(?:ed|ing)?\b/gu },
];

const MIRROR_RULES: readonly Rule<Mounting>[] = [
  { slug: "floor", pattern: /\b(?:floor|leaning|leaner|standing|cheval)(?: \w+)? mirrors?\b/gu },
  { slug: "tabletop", pattern: /\b(?:table ?top|table|makeup)(?: \w+)? mirrors?\b/gu },
  {
    slug: "wall",
    pattern: /\b(?:wall|hanging|mantel|mantle|vanity|bathroom)(?: \w+)? mirrors?\b|\bwall mount(?:ed|ing)?\b/gu,
  },
];

const OTHER_RULES: readonly Rule<Mounting>[] = [
  {
    slug: "wall",
    pattern: /\bwall (?:mount(?:ed|ing)?|hung|hanging|shel(?:f|ves|ving)|cabinets?|desks?)\b/gu,
  },
  { slug: "wall", pattern: /\bfloating(?: \w+)* (?:shel(?:f|ves|ving)|cabinets?|desks?|consoles?|vanit(?:y|ies))\b/gu },
  { slug: "wall", pattern: /\bfloating(?: \w+)* (?:night ?stands?|tables?|credenzas?|units?|stands?)\b/gu },
  { slug: "ceiling", pattern: /\bhanging(?: \w+)* chairs?\b/gu },
];

const RULES_FOR = new Map([
  ["lamp", LAMP_RULES],
  ["mirror", MIRROR_RULES],
]);

export function mountingOf(slug: string | null, { title, productType, breadcrumbs = [] }: Classifiable): Mounting {
  if (slug === null) {
    return "unknown";
  }
  const rules = RULES_FOR.get(slug);
  const found = firstMatch([title, productType ?? "", ...breadcrumbs.toReversed()], rules ?? OTHER_RULES);
  return found ?? (rules ? "unknown" : "floor");
}
