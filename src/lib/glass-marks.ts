export type GlassMarks = { marked: ReadonlySet<number>; triangles: number };

const BITS = 8;

export function packGlass({ marked, triangles }: GlassMarks): string {
  const bytes = new Uint8Array(Math.ceil(triangles / BITS));
  for (const triangle of marked) {
    const byte = Math.floor(triangle / BITS);
    bytes[byte] = (bytes[byte] ?? 0) + 2 ** (triangle % BITS);
  }
  return btoa(Array.from(bytes, (byte) => String.fromCodePoint(byte)).join(""));
}
