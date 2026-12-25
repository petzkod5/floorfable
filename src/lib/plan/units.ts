export type Units = "ft" | "m";

const FEET_PER_METER = 3.28084;

export function formatLength(meters: number, units: Units): string {
  if (units === "m") {
    return `${meters.toFixed(1)} m`;
  }
  const inches = Math.round(meters * FEET_PER_METER * 12);
  const rest = inches % 12;
  return rest > 0 ? `${Math.floor(inches / 12)} ft ${rest} in` : `${inches / 12} ft`;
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

export function formatSides({ width, depth }: { width: number; depth: number }, units: Units): string {
  const [across, deep] = [width, depth].map((side) => Math.round(side * (units === "m" ? 100 : FEET_PER_METER * 12)));
  return `${across} × ${deep} ${units === "m" ? "cm" : "in"}`;
}

export function formatArea(squareMeters: number, units: Units): string {
  return units === "m"
    ? `${squareMeters.toFixed(1)} m²`
    : `${Math.round(squareMeters * FEET_PER_METER ** 2).toLocaleString("en-US")} sq ft`;
}
