export function storable(text: string): string {
  return text.replaceAll(/[\0\p{Cs}]/gu, "");
}

export function parseStorableJson(json: string): unknown {
  return JSON.parse(json, (_, value: unknown) => (typeof value === "string" ? storable(value) : value));
}
