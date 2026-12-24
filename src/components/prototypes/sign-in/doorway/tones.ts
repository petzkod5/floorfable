export type Tone = readonly [red: number, green: number, blue: number];

type Surface = { dark: Tone; lit: Tone };

export const SURFACES = {
  side: { dark: [44, 47, 53], lit: [122, 105, 84] },
  end: { dark: [52, 56, 62], lit: [104, 92, 76] },
  ceiling: { dark: [36, 39, 44], lit: [98, 87, 72] },
  floor: { dark: [33, 34, 37], lit: [92, 74, 55] },
  reveal: { dark: [40, 43, 48], lit: [196, 158, 110] },
  trim: { dark: [66, 70, 77], lit: [160, 138, 108] },
} as const satisfies Record<string, Surface>;

export function toneOf({ dark, lit }: Surface, light: number, shade = 1): string {
  const mixed = dark.map((channel, index) => (channel + ((lit[index] ?? channel) - channel) * light) * shade);
  return `rgb(${mixed.map((channel) => Math.round(channel)).join(" ")})`;
}

export function warm(strength: number): string {
  return `rgb(255 199 122 / ${strength})`;
}

export function pale(strength: number): string {
  return `rgb(243 244 245 / ${strength})`;
}
