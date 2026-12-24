import { around, box, line, oval, repeat } from "./path.ts";

export function bed(width: number): string {
  const isDouble = width > 4;
  const pillow = isDouble ? width / 2 - 0.45 : width - 0.8;
  const pillows = isDouble
    ? box([-width / 2 + 0.3, 0.45, pillow, 1.35], 0.25) + box([0.15, 0.45, pillow, 1.35], 0.25)
    : box([-pillow / 2, 0.45, pillow, 1.35], 0.25);
  return [
    box([-width / 2, 0, width, 6.9], 0.15),
    line([-width / 2, 0.22], [width / 2, 0.22]),
    pillows,
    line([-width / 2, 2.4], [width / 2, 2.4]),
    line([-width / 2, 3], [width / 2 - 1.7, 3], [width / 2, 4.5]),
  ].join("");
}

export function nightstand(): string {
  return box([-0.75, 0.05, 1.5, 1.4], 0.1) + oval([0, 0.75], 0.38);
}

export function sofa(width: number, seats: number): string {
  const arm = 0.6;
  const seat = (width - 2 * arm) / seats;
  return [
    box([-width / 2, 0, width, 3.1], 0.35),
    repeat(seats, (index) => box([-width / 2 + arm + index * seat, 0.85, seat, 2.05], 0.2)),
  ].join("");
}

export function cornerSofa(width: number, depth: number): string {
  const left = -width / 2;
  return [
    `M${left} 0h${width}v3h${3 - width}v${depth - 3}h-3z`,
    line([left + 0.8, depth], [left + 0.8, 0.8], [left + width, 0.8]),
    line([left + 3, 3], [left + 0.8, 3]),
    line([left + 3, 3], [left + 3, 0.8]),
    line([left + 3 + (width - 3) / 2, 3], [left + 3 + (width - 3) / 2, 0.8]),
  ].join("");
}

export function lowTable(width: number, depth: number): string {
  return (
    box([-width / 2, -depth / 2, width, depth], 0.12) +
    box([-width / 2 + 0.2, -depth / 2 + 0.2, width - 0.4, depth - 0.4])
  );
}

export function rug(width: number, depth: number): string {
  return (
    box([-width / 2, -depth / 2, width, depth]) + box([-width / 2 + 0.35, -depth / 2 + 0.35, width - 0.7, depth - 0.7])
  );
}

export function roundRug(radius: number): string {
  return oval([0, 0], radius) + oval([0, 0], radius - 0.35);
}

export function chair(): string {
  return (
    box([-0.75, 0.2, 1.5, 1.45], 0.25) +
    line([-0.75, 0], [0.75, 0]) +
    line([-0.6, 0], [-0.6, 0.25]) +
    line([0.6, 0], [0.6, 0.25])
  );
}

export function table(width: number, depth: number, chairs: number): string {
  const step = width / chairs;
  return [
    box([-width / 2, -depth / 2, width, depth], 0.1),
    repeat(chairs, (index) => {
      const middle = -width / 2 + step * (index + 0.5);
      return seatBeside(middle, -depth / 2, -1) + seatBeside(middle, depth / 2, 1);
    }),
  ].join("");
}

function seatBeside(x: number, edge: number, outwards: 1 | -1): string {
  const back = edge + outwards * 1.35;
  return (
    line([x - 0.7, edge], [x - 0.7, back], [x + 0.7, back], [x + 0.7, edge]) +
    line([x - 0.7, back - outwards * 0.25], [x + 0.7, back - outwards * 0.25])
  );
}

export function roundTable(radius: number, chairs: number): string {
  return [
    oval([0, 0], radius),
    repeat(chairs, (index) => {
      const angle = (index / chairs) * 2 * Math.PI + 0.4;
      const reach = 0.72 / radius;
      return line(
        around([0, 0], radius, angle - reach),
        around([0, 0], radius + 1.3, angle - reach * 0.62),
        around([0, 0], radius + 1.3, angle + reach * 0.62),
        around([0, 0], radius, angle + reach),
      );
    }),
  ].join("");
}

export function desk(width: number): string {
  return (
    box([-width / 2, 0, width, 2.2]) +
    box([-0.8, 0.3, 1.6, 0.9], 0.08) +
    box([-0.8, 2.5, 1.6, 1.5], 0.35) +
    line([-0.7, 4.25], [0.7, 4.25])
  );
}

export function wardrobe(width: number): string {
  return [
    box([-width / 2, 0, width, 2]),
    line([-width / 2, 1], [width / 2, 1]),
    repeat(Math.floor(width / 0.55) - 1, (index) => {
      const x = -width / 2 + 0.5 + index * 0.55;
      return line([x - 0.08, 0.3], [x + 0.08, 1.7]);
    }),
  ].join("");
}

export function shelves(width: number): string {
  const bays = Math.round(width / 2.4);
  const bay = width / bays;
  return (
    box([-width / 2, 0, width, 1]) +
    repeat(bays - 1, (index) => line([-width / 2 + bay * (index + 1), 0], [-width / 2 + bay * (index + 1), 1]))
  );
}

export function grandPiano(): string {
  return [
    "M2.5 0h-5v3.2c0 1.5 1.1 1.9 1.7 3.1s.7 2.2 1.9 2.2c1 0 1.4-.7 1.4-1.6z",
    box([-2.2, -0.75, 4.4, 0.75]),
    line([-2.5, 0.35], [2.5, 0.35]),
    repeat(10, (index) => line([-1.8 + index * 0.4, -0.75], [-1.8 + index * 0.4, -0.2])),
    box([-1.4, -2.9, 2.8, 1.2], 0.15),
  ].join("");
}

export function fireplace(): string {
  return (
    box([-2.8, 0, 5.6, 1.4]) +
    line([-1.7, 1.4], [-1.2, 0.3], [1.2, 0.3], [1.7, 1.4]) +
    line([-2.8, 1.8], [2.8, 1.8], [2.8, 1.4]) +
    line([-2.8, 1.8], [-2.8, 1.4])
  );
}

export function lounger(): string {
  return box([-1.1, 0, 2.2, 6], 0.2) + line([-1.1, 1.9], [1.1, 1.9]) + box([-0.75, 0.3, 1.5, 0.9], 0.2);
}
