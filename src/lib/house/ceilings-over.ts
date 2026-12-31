import { patchOf } from "../plan/furniture/footing.ts";
import type { Ceiling } from "../plan/furniture/footing.ts";
import type { Spot } from "../plan/geometry.ts";
import { WALL_HEIGHT } from "../plan/walls.ts";
import { isCoveredOutside } from "./level.ts";
import type { Level } from "./level.ts";
import { cornersOfSlab, outlinesOf } from "./shell.ts";

export function ceilingsOver(levels: Level[], { base }: Level): Ceiling[] {
  const upwards = levels.filter((level) => level.base >= base);
  return upwards.map((level, index) => {
    const above = upwards[index + 1];
    const covers = [...roofsOf(level), ...(above ? floorsOf(above) : [])];
    return {
      height: level.base - base + WALL_HEIGHT,
      covers: covers.map((corners) => patchOf(corners)),
      gaps: outlinesOf(above?.holes ?? []).map((corners) => patchOf(corners)),
    };
  });
}

function roofsOf({ cover, placed }: Level): Spot[][] {
  const porches = placed.rooms.filter((room) => isCoveredOutside(room));
  return [...cover.map((slab) => cornersOfSlab(slab)), ...porches.map(({ corners }) => corners)];
}

function floorsOf({ cover, placed }: Level): Spot[][] {
  return [...cover.map((slab) => cornersOfSlab(slab)), ...placed.rooms.map(({ corners }) => corners)];
}
