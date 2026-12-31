export const FINISH_NAMES = ["wood", "cloth", "painted", "ceramic", "metal", "glass", "lampshade", "stone"] as const;

export type FinishName = (typeof FINISH_NAMES)[number];
export type Finish = { roughness: number; metalness: number };

export const FINISHES: Record<FinishName, Finish> = {
  wood: { roughness: 0.6, metalness: 0 },
  cloth: { roughness: 1, metalness: 0 },
  painted: { roughness: 0.5, metalness: 0 },
  ceramic: { roughness: 0.12, metalness: 0 },
  metal: { roughness: 0.32, metalness: 1 },
  glass: { roughness: 0.06, metalness: 0 },
  lampshade: { roughness: 0.9, metalness: 0 },
  stone: { roughness: 0.3, metalness: 0 },
};
