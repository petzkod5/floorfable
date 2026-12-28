import type { Spot } from "../plan/geometry.ts";

const LONGEST_TEXT = 200;

export function shorten(text: string): string {
  return text.length > LONGEST_TEXT ? `${text.slice(0, LONGEST_TEXT)}…` : text;
}

export function round(meters: number): number {
  return Math.round(meters * 100) / 100 + 0;
}

export function roundSpot({ x, z }: Spot): Spot {
  return { x: round(x), z: round(z) };
}

export function roundAngle(degrees: number): number {
  const turned = ((degrees % 360) + 360) % 360;
  return (Math.round(turned * 10) / 10) % 360;
}
