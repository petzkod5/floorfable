import type { Point } from "./house.ts";

export function box([x, y, width, height]: readonly [number, number, number, number], radius = 0): string {
  const across = width - 2 * radius;
  const down = height - 2 * radius;
  const corner = (toX: number, toY: number): string => `a${radius} ${radius} 0 0 1 ${toX} ${toY}`;
  return [
    `M${x + radius} ${y}h${across}${corner(radius, radius)}`,
    `v${down}${corner(-radius, radius)}`,
    `h${-across}${corner(-radius, -radius)}`,
    `v${-down}${corner(radius, -radius)}z`,
  ].join("");
}

export function line(...points: Point[]): string {
  return `M${points.map(([x, y]) => `${x} ${y}`).join("L")}`;
}

export function oval([x, y]: Point, across: number, down = across): string {
  const half = `a${across} ${down} 0 1 1`;
  return `M${x - across} ${y}${half} ${2 * across} 0${half} ${-2 * across} 0z`;
}

export function repeat(count: number, draw: (index: number) => string): string {
  return Array.from({ length: count }, (_, index) => draw(index)).join("");
}

export function around(center: Point, distance: number, angle: number): Point {
  return [round(center[0] + distance * Math.cos(angle)), round(center[1] + distance * Math.sin(angle))];
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000;
}
