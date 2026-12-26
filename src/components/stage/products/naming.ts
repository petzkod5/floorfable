import type { ShownProduct } from "../../../lib/plan/furniture/catalog.ts";

const COUNTS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const FABRICS =
  /upholster|cushion|tufted|boucl|velvet|linen|leather|fabric|chenille|mohair|nubuck|suede|sheepskin|shearling|wool|cotton|weave|performance/iu;

export function isUpholstered({ title }: ShownProduct): boolean {
  return FABRICS.test(title);
}

export function isRound({ title }: ShownProduct): boolean {
  return /\b(?:round|oval|circular|circle|drum)\b/iu.test(title);
}

export function countIn({ title }: ShownProduct, part: "drawer" | "door"): number | null {
  const [, said = ""] = new RegExp(String.raw`\b(\d+|${COUNTS.join("|")})[- ]${part}`, "iu").exec(title) ?? [];
  const count = Number(said) || COUNTS.indexOf(said.toLowerCase()) + 1;
  return count > 0 && count <= 24 ? count : null;
}
