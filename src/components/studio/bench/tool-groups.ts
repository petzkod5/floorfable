import type { ToolKey } from "../dock/studio-tools.ts";
import type { Tool } from "../dock/tool.ts";

export type ToolGroup = { label: string; keys: readonly ToolKey[] };

export const TOOL_GROUPS: readonly ToolGroup[] = [
  {
    label: "Build",
    keys: ["choose", "room", "wall", "divide", "door", "window", "passage", "close", "stairs", "floors", "roof"],
  },
  { label: "Decorate", keys: ["simple", "cabinets", "appliances", "bathroom", "stores", "paint", "flooring"] },
  { label: "Ask AI", keys: ["assistant", "design"] },
  { label: "View", keys: ["rooms", "sunlight", "bare", "photo", "album", "settings"] },
];

export function isMatch({ label, detail, also = "" }: Pick<Tool, "label" | "detail" | "also">, query: string): boolean {
  const text = `${label} ${detail} ${also}`.toLowerCase();
  return wordsOf(query).every((word) => text.includes(word));
}

export function wordsOf(query: string): string[] {
  return query.toLowerCase().split(/\s+/u).filter(Boolean);
}
