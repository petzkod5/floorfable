import type { PaintColor } from "./plan/paint/coats.ts";

export type NamedPaint = { name: string; color: string };

export const PAINT_COLORS: NamedPaint[] = [
  { name: "Linen", color: "#e6d8bf" },
  { name: "Butter", color: "#edcf7a" },
  { name: "Blush", color: "#e0ab9b" },
  { name: "Terracotta", color: "#b9583a" },
  { name: "Sage", color: "#9fb08c" },
  { name: "Forest", color: "#2f5a45" },
  { name: "Sky", color: "#9cc3d9" },
  { name: "Harbor", color: "#3f7394" },
  { name: "Navy", color: "#24385e" },
  { name: "Plum", color: "#6d3f5b" },
  { name: "Charcoal", color: "#43474b" },
];

export const FIRST_PAINT = "#9fb08c";

export function paintName(color: PaintColor): string {
  if (color === null) {
    return "No paint";
  }
  return PAINT_COLORS.find((paint) => paint.color === color)?.name ?? "Your own mix";
}
