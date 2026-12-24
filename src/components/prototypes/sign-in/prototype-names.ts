export const PROTOTYPE_NAMES = ["drawing", "sunlight", "doorway"] as const;

export type PrototypeName = (typeof PROTOTYPE_NAMES)[number];

export function prototypeCalled(name: unknown): PrototypeName {
  return PROTOTYPE_NAMES.find((known) => known === name) ?? "drawing";
}
