export const UNITS = ["ft", "m"] as const;
export type Units = (typeof UNITS)[number];

const FEET_PER_METER = 3.28084;
const CENTIMETERS_PER_INCH = 2.54;
const METRIC = /^(?<value>\d+(?:\.\d+)?)\s*(?<unit>cm|m)?$/u;
const IMPERIAL = /^(?:(?<feet>\d+(?:\.\d+)?)\s*(?:'|ft|feet))?\s*(?:(?<inches>\d+(?:\.\d+)?)\s*(?:"|in|inches)?)?$/u;

export function formatLength(meters: number, units: Units): string {
  if (units === "m") {
    return `${meters.toFixed(1)} m`;
  }
  const inches = Math.round(meters * FEET_PER_METER * 12);
  const rest = inches % 12;
  return rest > 0 ? `${Math.floor(inches / 12)} ft ${rest} in` : `${inches / 12} ft`;
}

export function formatExactLength(meters: number, units: Units): string {
  if (units === "m") {
    return `${meters.toFixed(2)} m`;
  }
  return meters * FEET_PER_METER < 1 ? formatStep(meters, units) : formatLength(meters, units);
}

export function formatStep(meters: number, units: Units): string {
  const small = units === "m" ? Math.round(meters * 100) : Math.round(meters * FEET_PER_METER * 12);
  if (small >= (units === "m" ? 100 : 12)) {
    return formatLength(meters, units);
  }
  return `${small} ${units === "m" ? "cm" : "in"}`;
}

export function formatDistance(meters: number, units: Units): string {
  return units === "m" ? formatLength(meters, units) : `${Math.round(meters * FEET_PER_METER)} ft`;
}

export function formatWidth(meters: number, units: Units): string {
  return units === "m" ? `${Math.round(meters * 100)} cm` : `${Math.round(meters * FEET_PER_METER * 24) / 2}"`;
}

export function formatSides({ width, depth }: { width: number; depth: number }, units: Units): string {
  const [across, deep] = [width, depth].map((side) => Math.round(side * (units === "m" ? 100 : FEET_PER_METER * 12)));
  return `${across} × ${deep} ${units === "m" ? "cm" : "in"}`;
}

export function formatSize(size: { width: number; depth: number; height: number }, units: Units): string {
  const sides = [
    { side: size.width, way: "wide" },
    { side: size.depth, way: "deep" },
    { side: size.height, way: "high" },
  ];
  return sides
    .map(({ side, way }) => ({ small: Math.round(side * (units === "m" ? 100 : FEET_PER_METER * 12)), way }))
    .filter(({ small }) => small > 0)
    .map(({ small, way }) => `${small} ${units === "m" ? "cm" : "in"} ${way}`)
    .join(", ");
}

export function toCentimeters(small: number, units: Units): number {
  return units === "m" ? small : Math.round(small * CENTIMETERS_PER_INCH * 10) / 10;
}

export function formatArea(squareMeters: number, units: Units): string {
  return units === "m"
    ? `${squareMeters.toFixed(1)} m²`
    : `${Math.round(squareMeters * FEET_PER_METER ** 2).toLocaleString("en-US")} sq ft`;
}

const PER_METER: Record<string, number> = { m: 1, cm: 100, ft: FEET_PER_METER };

export function parseLength(text: string, units: Units): number | null {
  const typed = text.trim().toLowerCase().replaceAll(",", ".").replaceAll(/[’′]/gu, "'").replaceAll(/[”″]/gu, '"');
  const metric = METRIC.exec(typed)?.groups;
  if (metric) {
    return Number(metric["value"]) / (PER_METER[metric["unit"] ?? units] ?? 1);
  }
  const imperial = IMPERIAL.exec(typed)?.groups;
  return imperial ? parseImperial(imperial) : null;
}

export function parseSmallLength(text: string, units: Units): number | null {
  const isBare = /^\s*\d+(?:[.,]\d+)?\s*$/u.test(text);
  return parseLength(isBare ? `${text} ${units === "m" ? "cm" : "in"}` : text, units);
}

function parseImperial({ feet, inches }: Record<string, string | undefined>): number | null {
  if (feet === undefined && inches === undefined) {
    return null;
  }
  return (Number(feet ?? 0) + Number(inches ?? 0) / 12) / FEET_PER_METER;
}
