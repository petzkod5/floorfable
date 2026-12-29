import type { StudioParts } from "../studio-parts.ts";

export function isChoosing({ panel, decorating: { choice } }: Pick<StudioParts, "panel" | "decorating">): boolean {
  return panel.name !== null || (choice !== null && choice.step !== "wheel");
}
