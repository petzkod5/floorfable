import { z } from "zod";

import { SavedRecord, useSavedRecord } from "../../saved-record.ts";
import { useIsCompact } from "../use-is-compact.ts";

const benchSchema = z.object({
  edge: z.enum(["left", "right"]).nullable(),
  x: z.number(),
  y: z.number(),
  isHidden: z.boolean(),
  hasNames: z.boolean(),
});
export type BenchPlace = z.infer<typeof benchSchema>;

export const FIND_FIELD = "find-in-studio";
export const EDGE_GAP = 12;
const BELOW_TITLE = 64;
const OPTIONS_WIDTH = 308;
const OPTIONS_GAP = 8;
const WIDTHS = { named: 156, plain: 134 };

const kept = new SavedRecord<BenchPlace>({
  key: "floorfable.tools",
  schema: benchSchema,
  first: { edge: "left", x: EDGE_GAP, y: BELOW_TITLE, isHidden: false, hasNames: true },
});

export function useBench(): BenchPlace {
  return useSavedRecord(kept);
}

export function getBench(): BenchPlace {
  return kept.get();
}

export function changeBench(change: Partial<BenchPlace>): void {
  kept.set({ ...kept.get(), ...change });
}

export function widthOfBench({ hasNames }: Pick<BenchPlace, "hasNames">): number {
  return hasNames ? WIDTHS.named : WIDTHS.plain;
}

export function placeBench(now: BenchPlace, windowWidth: number): Record<string, string> {
  const width = widthOfBench(now);
  const furthest = `calc(100vw - ${width + EDGE_GAP}px)`;
  const from = { left: `${EDGE_GAP}px`, right: furthest };
  const x = now.edge === null ? `clamp(${EDGE_GAP}px, ${now.x}px, ${furthest})` : from[now.edge];
  return {
    "--bench-width": `${width}px`,
    "--bench-x": x,
    "--bench-y": `${now.y}px`,
    "--options-width": `${OPTIONS_WIDTH}px`,
    "--options-x": now.isHidden ? hiddenOptionsAt(now) : besideBench(now, windowWidth),
  };
}

function besideBench(now: BenchPlace, windowWidth: number): string {
  const width = widthOfBench(now);
  const isRightOfIt = now.edge === "left" || (now.edge === null && now.x + width + OPTIONS_WIDTH < windowWidth);
  return isRightOfIt
    ? `calc(var(--bench-x) + ${width + OPTIONS_GAP}px)`
    : `calc(var(--bench-x) - ${OPTIONS_WIDTH + OPTIONS_GAP}px)`;
}

function hiddenOptionsAt({ edge }: BenchPlace): string {
  return edge === "right" ? `calc(100vw - ${OPTIONS_WIDTH + EDGE_GAP}px)` : `${EDGE_GAP}px`;
}

export function useIsBenchShown(): boolean {
  const { isHidden } = useBench();
  return !useIsCompact() && !isHidden;
}
