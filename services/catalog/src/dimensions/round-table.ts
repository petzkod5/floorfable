import { NUMBER, UNIT } from "./grammar.ts";
import type { Shape } from "./shape.ts";

const KIND = String.raw`coffee|cocktail|side|end|accent|dining|bistro|pedestal|nesting|occasional|outdoor|patio|garden|conference|kitchen`;
const MATERIAL = String.raw`glass|marble|stone|travertine|concrete|wood|wooden|oak|walnut|metal`;
const ROUND_TABLE = new RegExp(
  String.raw`(?<!\b(?:half|semi|demi|quarter|not|non)[ -]?)\b(?:round|circular) (?:(?:${KIND}|${MATERIAL}) ){0,3}(?:tables?|tabletop|table top)\b|\btable[ ,(–-]+round\)?$`,
  "imu",
);
const WIDTH = new RegExp(
  String.raw`\d\s*(?:${UNIT})?\s*(?:w|l|wide|width|long|length)\b|\b(?:w|l|width|length)\b[^\w\n]{0,4}(?:${NUMBER})`,
  "iu",
);

export function isRoundTable(text: string, { table }: Shape): boolean {
  return table === "round" || (table === "any" && ROUND_TABLE.test(text));
}

export function statesAWidth(text: string): boolean {
  return WIDTH.test(text);
}
