import type { Spot } from "../plan/geometry.ts";

const LONGEST_TEXT = 200;
const CENTIMETERS = 100;
const TENTHS_OF_DEGREES = 10;

export function shorten(text: string): string {
  return text.length > LONGEST_TEXT ? `${text.slice(0, LONGEST_TEXT)}…` : text;
}

export function round(meters: number, stepsPerMeter = CENTIMETERS): number {
  return Math.round(meters * stepsPerMeter) / stepsPerMeter + 0;
}

export function roundSpot({ x, z }: Spot): Spot {
  return { x: round(x), z: round(z) };
}

export function roundAngle(degrees: number, stepsPerDegree = TENTHS_OF_DEGREES): number {
  const turned = ((degrees % 360) + 360) % 360;
  return (Math.round(turned * stepsPerDegree) / stepsPerDegree) % 360;
}
