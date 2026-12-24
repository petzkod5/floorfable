export const VARIANTS = [
  { key: "A", name: "Guest list" },
  { key: "B", name: "Desk" },
  { key: "C", name: "In the studio menu" },
] as const;

export type VariantKey = (typeof VARIANTS)[number]["key"];

export function toVariant(wanted: string | null): VariantKey {
  return VARIANTS.find(({ key }) => key === wanted)?.key ?? "A";
}
