import type { Triple } from "./chart.ts";

export const RAYS = 64;
const GOLDEN = 0.618034;

export function directionsOver(rays: number): Triple[] {
  return Array.from({ length: rays }, (_, ray) => {
    const reach = Math.sqrt((ray + 0.5) / rays);
    const angle = 2 * Math.PI * ((ray * GOLDEN) % 1);
    return [reach * Math.cos(angle), reach * Math.sin(angle), Math.sqrt(1 - reach * reach)];
  });
}
