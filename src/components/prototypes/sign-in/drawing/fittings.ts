import { around, box, line, oval, repeat } from "./path.ts";

export function counter(width: number): string {
  return box([-width / 2, 0, width, 2.1]);
}

export function sink(): string {
  return box([-1.25, 0.35, 1.2, 1.4], 0.2) + box([0.05, 0.35, 1.2, 1.4], 0.2) + line([0, 0.15], [0, 0.65]);
}

export function hob(): string {
  return [
    box([-1.2, 0.15, 2.4, 1.8], 0.1),
    oval([-0.6, 0.6], 0.32),
    oval([0.6, 0.6], 0.26),
    oval([-0.6, 1.45], 0.26),
    oval([0.6, 1.45], 0.32),
  ].join("");
}

export function fridge(): string {
  return (
    box([-1.45, 0, 2.9, 2.5]) +
    line([-1.45, 2.3], [1.45, 2.3]) +
    line([-1.45, 0], [1.45, 2.3]) +
    line([1.45, 0], [-1.45, 2.3])
  );
}

export function island(width: number, stools: number): string {
  const step = width / stools;
  return [
    box([-width / 2, -1.5, width, 3]),
    repeat(stools, (index) => oval([-width / 2 + step * (index + 0.5), 2.2], 0.6)),
  ].join("");
}

export function bathtub(): string {
  return box([-2.8, 0, 5.6, 2.7]) + box([-2.5, 0.3, 5, 2.1], 0.8) + oval([-1.9, 1.35], 0.13);
}

export function shower(width: number, depth: number): string {
  return [
    box([-width / 2, 0, width, depth]),
    line([-width / 2, 0], [width / 2, depth]),
    line([width / 2, 0], [-width / 2, depth]),
    oval([0, depth / 2], 0.2),
  ].join("");
}

export function toilet(): string {
  return box([-0.8, 0, 1.6, 0.7], 0.1) + oval([0, 1.55], 0.62, 0.85) + oval([0, 1.6], 0.42, 0.62);
}

export function basins(width: number, count: number): string {
  const step = width / count;
  return [
    box([-width / 2, 0, width, 1.8]),
    repeat(count, (index) => {
      const middle = -width / 2 + step * (index + 0.5);
      return oval([middle, 1], 0.72, 0.52) + line([middle, 0.15], [middle, 0.62]);
    }),
  ].join("");
}

export function stairs(width: number, treads: number): string {
  const going = 0.92;
  const run = treads * going;
  const landing = run - 0.5;
  return [
    box([-width / 2, 0, width, run]),
    repeat(treads - 1, (index) => line([-width / 2, going * (index + 1)], [width / 2, going * (index + 1)])),
    line([0, landing], [0, 0.6]),
    line([-0.35, 1.2], [0, 0.6], [0.35, 1.2]),
    oval([0, landing], 0.14),
  ].join("");
}

export function lift(width: number, depth: number): string {
  return (
    box([-width / 2, 0, width, depth]) +
    line([-width / 2, 0], [width / 2, depth]) +
    line([width / 2, 0], [-width / 2, depth])
  );
}

export function railing(width: number): string {
  return line([-width / 2, 0], [width / 2, 0]) + line([-width / 2, 0.3], [width / 2, 0.3]);
}

export function plant(radius: number): string {
  return [
    oval([0, 0], radius * 0.42),
    repeat(9, (index) => {
      const angle = (index / 9) * 2 * Math.PI;
      const [x, y] = around([0, 0], radius, angle);
      const [startX, startY] = around([0, 0], radius * 0.2, angle);
      const [bendX, bendY] = around([0, 0], radius * 0.75, angle + 0.42);
      const [backX, backY] = around([0, 0], radius * 0.75, angle - 0.42);
      return `M${startX} ${startY}Q${bendX} ${bendY} ${x} ${y}Q${backX} ${backY} ${startX} ${startY}`;
    }),
  ].join("");
}

export function tree(radius: number): string {
  const lobes = 11;
  const [startX, startY] = around([0, 0], radius, 0);
  const bump = radius * Math.sin(Math.PI / lobes) * 1.12;
  return [
    `M${startX} ${startY}`,
    repeat(lobes, (index) => {
      const [x, y] = around([0, 0], radius, ((index + 1) / lobes) * 2 * Math.PI);
      return `A${bump} ${bump} 0 0 1 ${x} ${y}`;
    }),
    repeat(7, (index) => {
      const angle = (index / 7) * 2 * Math.PI + 0.3;
      return line(around([0, 0], 0.35, angle), around([0, 0], radius * (index % 2 === 0 ? 0.8 : 0.55), angle + 0.12));
    }),
    oval([0, 0], 0.35),
  ].join("");
}
