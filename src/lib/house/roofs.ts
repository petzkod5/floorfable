import { cornersOf, wallBox } from "../plan/box.ts";
import { boundsOf, crossingsAt } from "../plan/geometry.ts";
import type { Bounds, Spot } from "../plan/geometry.ts";
import type { Room, Wall } from "../plan/model.ts";
import type { Slab } from "../plan/roof.ts";
import { runsBetweenCrossings, runWithin } from "../plan/runs.ts";
import type { Row, Run } from "../plan/runs.ts";
import { WALL_HEIGHT } from "../plan/walls.ts";
import { cutBelow, cutFaces } from "./cut-faces.ts";
import { triangulate } from "./cut.ts";
import { isCoveredOutside, STOREY_HEIGHT } from "./level.ts";
import type { Level } from "./level.ts";
import { boundsOfBlock, CELL, clearBlock, largestBlock, maskWithin, maskWithout, shareMarked } from "./mask.ts";
import type { Block, Mask } from "./mask.ts";
import { porchFaces } from "./porches.ts";
import { USUAL_ROOF } from "./roof-plan.ts";
import type { RoofPlan } from "./roof-plan.ts";
import { flatRoof, flushWithWalls, gableRoof, hipRoof, leanToRoof, longerAxis, mergeRoofs } from "./roof-shapes.ts";
import type { Axis, RoofFaces } from "./roof-shapes.ts";
import { cornersOfSlab } from "./shell.ts";

type Way = { axis: Axis; way: number };
type Site = { walls: Wall[]; region: Mask; above: Mask | null; eave: number; plan: RoofPlan };

const SMALLEST_AREA = 0.8;
const NARROWEST = 0.4;
const MOST_AREAS = 12;
const TO_OUTER_FACE = 0.1;
const INTO_WALL = 0.02;
const TO_SPARE = 0.01;
const DEEPEST_LEAN_TO = 4.5;
const HIGHEST_LEAN_TO = 1;
const LOW_PITCH = 4;
const MOSTLY = 0.5;
const WAYS: Way[] = [
  { axis: "x", way: 1 },
  { axis: "x", way: -1 },
  { axis: "z", way: 1 },
  { axis: "z", way: -1 },
];

export function findRoofs(levels: Level[], roofPlan: RoofPlan | null): RoofFaces {
  const plan = roofPlan ?? USUAL_ROOF;
  const roofed = levels.filter(({ base }) => base >= 0);
  const extent = boundsOf(roofed.flatMap(({ placed }) => outlineOf(placed.walls, placed.rooms)));
  const pieces = roofed.flatMap((level) => {
    const next = roofed.find(({ base }) => base > level.base);
    const above = next ? maskOver(extent, next.cover, next.placed.rooms) : null;
    const roofedRooms = level.placed.rooms.filter((room) => isCoveredOutside(room));
    const covered = maskOver(extent, level.cover, roofedRooms);
    const region = above ? maskWithout(covered, above) : covered;
    const site = { walls: level.placed.walls, region, above, eave: level.base + STOREY_HEIGHT, plan };
    const roof = keepAboveCeilings(mergeRoofs(coverRegion(site)), level);
    return [next ? cutAtHouse(roof, next) : roof, porchFaces(level)];
  });
  return mergeRoofs(pieces);
}

function keepAboveCeilings({ shingles, trim, walls }: RoofFaces, { base, cover, placed }: Level): RoofFaces {
  const height = base + WALL_HEIGHT + TO_SPARE;
  const ceilings = [
    ...cover.map((slab) => cornersOfSlab(widened(slab))),
    ...placed.rooms.filter((room) => isCoveredOutside(room)).flatMap(({ corners }) => triangulate(corners)),
  ];
  return { shingles: cutBelow(shingles, height, ceilings), trim: cutBelow(trim, height, ceilings), walls };
}

function widened({ x, z, width, depth }: Slab): Slab {
  return { x: x - TO_SPARE, z: z - TO_SPARE, width: width + TO_SPARE * 2, depth: depth + TO_SPARE * 2 };
}

function cutAtHouse({ shingles, trim, walls }: RoofFaces, { cover, placed }: Level): RoofFaces {
  const holes = [
    ...cover.map((slab) => cornersOfSlab(slab)),
    ...placed.walls.map((wall) => cornersOf(wallBox(wall, undefined, -INTO_WALL))),
    ...placed.rooms.flatMap(({ corners }) => triangulate(corners)),
  ];
  return { shingles: cutFaces(shingles, holes), trim: cutFaces(trim, holes), walls: cutFaces(walls, holes) };
}

function outlineOf(walls: Level["placed"]["walls"], rooms: Level["placed"]["rooms"]): Spot[] {
  return [...walls.flatMap(({ start, end }) => [start, end]), ...rooms.flatMap(({ corners }) => corners)];
}

function maskOver(extent: Bounds, cover: Slab[], rooms: Room[]): Mask {
  return maskWithin(extent, (z, row) => [...slabRuns(z, row, cover), ...roomRuns(z, row, rooms)]);
}

function slabRuns(at: number, row: Row, cover: Slab[]): Run[] {
  return cover.filter(({ z, depth }) => at >= z && at <= z + depth).map(({ x, width }) => runWithin(row, x, x + width));
}

function roomRuns(z: number, row: Row, rooms: Room[]): Run[] {
  return rooms.flatMap(({ corners }) => runsBetweenCrossings(row, crossingsAt(z, corners)));
}

function coverRegion(site: Site): RoofFaces[] {
  const left = { ...site.region, cells: Uint8Array.from(site.region.cells) };
  const blocks: Block[] = [];
  while (blocks.length < MOST_AREAS) {
    const block = largestBlock(left);
    const isWorthwhile = block.columns * block.rows * CELL ** 2 > SMALLEST_AREA;
    if (!isWorthwhile || Math.min(block.columns, block.rows) * CELL < NARROWEST) {
      break;
    }
    clearBlock(left, block);
    blocks.push(block);
  }
  const [main, ...others] = blocks;
  return main ? [mainRoof(main, site), ...others.map((block) => sideRoof(block, main, site))] : [];
}

function mainRoof(block: Block, site: Site): RoofFaces {
  const { ridge } = site.plan;
  const wanted = ridge === "down" ? "z" : "x";
  const axis = ridge === null || site.above ? longerAxis(boundsOfBlock(site.region, block)) : wanted;
  return leanAgainstHouse(block, site) ?? roofOver(block, axis, site);
}

function sideRoof(block: Block, main: Block, site: Site): RoofFaces {
  const lean = leanAgainstHouse(block, site);
  if (lean) {
    return lean;
  }
  const out = WAYS.find((way) => sticksOut(block, main, way));
  const grown = out ? growInto(block, main, { out, region: site.region }) : block;
  const axis = out?.axis ?? longerAxis(boundsOfBlock(site.region, grown));
  return roofOver(grown, axis, site);
}

function roofOver(block: Block, axis: Axis, { walls, region, above, eave, plan }: Site): RoofFaces {
  const bounds = flushWithWalls(toOuterFaces(boundsOfBlock(region, block)), walls);
  const area = { bounds, eave, slope: (above ? Math.min(plan.pitch, LOW_PITCH) : plan.pitch) / 12 };
  if (plan.shape === "flat") {
    return flatRoof(area);
  }
  return plan.shape === "hip" ? hipRoof(area) : gableRoof(area, axis);
}

function leanAgainstHouse(block: Block, { region, above, eave, plan }: Site): RoofFaces | null {
  if (!above || plan.shape === "flat") {
    return null;
  }
  const [toward] = WAYS.map((way) => ({ ...way, share: shareMarked(above, stripBeside(block, way)) }))
    .filter(({ share, axis }) => share > MOSTLY && depthAlong(block, axis) * CELL < DEEPEST_LEAN_TO)
    .toSorted((first, second) => second.share * reachOf(block, second) - first.share * reachOf(block, first));
  if (!toward) {
    return null;
  }
  const slope = Math.min(plan.pitch, LOW_PITCH) / 12;
  const depth = depthAlong(block, toward.axis) * CELL;
  return leanToRoof(
    { bounds: toOuterFaces(boundsOfBlock(region, block)), eave, slope: Math.min(slope, HIGHEST_LEAN_TO / depth) },
    { axis: toward.axis, way: -toward.way },
  );
}

function growInto(block: Block, main: Block, { out, region }: { out: Way; region: Mask }): Block {
  const half = Math.floor(depthAlong(main, out.axis) / 2);
  let grown = block;
  for (let step = 0; step < half; step++) {
    if (shareMarked(region, stripBeside(grown, { ...out, way: -out.way })) < 1) {
      break;
    }
    grown = widen(grown, { ...out, way: -out.way });
  }
  return grown;
}

function widen(block: Block, { axis, way }: Way): Block {
  if (axis === "x") {
    return { ...block, column: block.column - (way < 0 ? 1 : 0), columns: block.columns + 1 };
  }
  return { ...block, row: block.row - (way < 0 ? 1 : 0), rows: block.rows + 1 };
}

function sticksOut(block: Block, main: Block, { axis, way }: Way): boolean {
  const [start, size, mainStart, mainSize] =
    axis === "x"
      ? [block.column, block.columns, main.column, main.columns]
      : [block.row, block.rows, main.row, main.rows];
  return way > 0 ? start >= mainStart + mainSize : start + size <= mainStart;
}

function stripBeside(block: Block, { axis, way }: Way): Block {
  if (axis === "x") {
    return { ...block, column: way > 0 ? block.column + block.columns : block.column - 1, columns: 1 };
  }
  return { ...block, row: way > 0 ? block.row + block.rows : block.row - 1, rows: 1 };
}

function depthAlong({ columns, rows }: Block, axis: Axis): number {
  return axis === "x" ? columns : rows;
}

function reachOf({ columns, rows }: Block, { axis }: Way): number {
  return axis === "x" ? rows : columns;
}

function toOuterFaces({ left, right, top, bottom }: Bounds): Bounds {
  return {
    left: left - TO_OUTER_FACE,
    right: right + TO_OUTER_FACE,
    top: top - TO_OUTER_FACE,
    bottom: bottom + TO_OUTER_FACE,
  };
}
