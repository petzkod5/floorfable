import type { Finish, FloorMaterial } from "./flooring.ts";

type NamedColor = { name: string; color: string };

export const FLOOR_COLORS: Record<FloorMaterial, NamedColor[]> = {
  wood: [
    { name: "Pale ash", color: "#d8c3a0" },
    { name: "Honey", color: "#b9803f" },
    { name: "Chestnut", color: "#87502f" },
    { name: "Walnut", color: "#5a3d2b" },
    { name: "Ebony", color: "#2e2621" },
  ],
  tile: [
    { name: "White", color: "#f0efea" },
    { name: "Sand", color: "#d3c09c" },
    { name: "Terracotta", color: "#b0644a" },
    { name: "Slate", color: "#59656d" },
    { name: "Black", color: "#232527" },
  ],
  concrete: [
    { name: "Chalk", color: "#dcdbd5" },
    { name: "Warm gray", color: "#a59c91" },
    { name: "Clay", color: "#a77860" },
    { name: "Graphite", color: "#5d6062" },
    { name: "Charcoal", color: "#37393b" },
  ],
  carpet: [
    { name: "Ivory", color: "#e4ddcf" },
    { name: "Oatmeal", color: "#c4b59f" },
    { name: "Dove gray", color: "#99958f" },
    { name: "Moss", color: "#6b7357" },
    { name: "Midnight", color: "#343d4f" },
  ],
};

export function finishName(finish: Finish): string {
  const color = FLOOR_COLORS[finish.material].find((named) => named.color === finish.color);
  return color ? `${color.name.toLowerCase()} ${finish.material}` : `${finish.material} in your own mix`;
}

export function describeLaying(finish: Finish | null, where: string): string {
  return finish ? `laid ${finishName(finish)} in ${where}` : `put the usual floor back in ${where}`;
}
