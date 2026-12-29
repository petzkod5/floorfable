import { BoxGeometry, BufferAttribute, Color } from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { StandingDoor } from "../../lib/house/standing-doors.ts";
import type { FrameBar } from "../../lib/plan/casings.ts";
import { doorFrame } from "../../lib/plan/door-frames.ts";
import type { Surrounded } from "../../lib/plan/door-frames.ts";
import type { Wall } from "../../lib/plan/model.ts";
import { colorAt, onStorey } from "../../lib/plan/paint/coats.ts";
import type { Coat, PaintTarget } from "../../lib/plan/paint/coats.ts";
import { framesIn } from "../../lib/plan/paint/frames.ts";
import { windowFrame } from "../../lib/plan/window-frames.ts";
import { mixPaint } from "./edit/preview.ts";
import type { Preview } from "./edit/preview.ts";
import { furniturePatches } from "./indoor-light/furniture-patches.ts";
import type { PieceInShape } from "./indoor-light/furniture-patches.ts";
import { setPatches } from "./indoor-light/patches.ts";
import { layFlat } from "./rising-walls.ts";
import type { DrawRise } from "./rising-walls.ts";
import { DOOR_HANDLE, FOAM, FRONT_DOOR, GARAGE_DOOR } from "./stage-colors.ts";
import { placePiece } from "./wall-geometry.ts";

export type WoodenPart = {
  wall: Wall;
  target: PaintTarget;
  bars: FrameBar[];
  color: string;
  isPainted: boolean;
  blocksLight: boolean;
  hasLips?: boolean;
};

const HALVES = 2;
const CORNERS_PER_BAR = 32;
const TRIANGLES_PER_BAR = 20;
const DOOR_COLORS = { front: FRONT_DOOR, garage: GARAGE_DOOR };

export function framesOf(storey: number, surrounded: Surrounded): WoodenPart[] {
  const { walls } = surrounded;
  return walls
    .flatMap((wall) =>
      framesIn(wall).map((frame) => ({
        wall,
        target: onStorey(frame, storey),
        bars:
          frame.opening.kind === "window"
            ? windowFrame(wall, frame.opening, walls)
            : doorFrame(wall, frame.opening, surrounded),
        color: FOAM,
        isPainted: true,
        blocksLight: frame.opening.kind === "window",
        hasLips: true,
      })),
    )
    .filter(({ bars }) => bars.length > 0);
}

export function partsOfDoors(doors: StandingDoor[]): WoodenPart[] {
  return doors
    .flatMap(({ kind, wall, target, painted, handles }) => [
      { wall, target, bars: painted, color: DOOR_COLORS[kind], isPainted: true, blocksLight: false },
      { wall, target, bars: handles, color: DOOR_HANDLE, isPainted: false, blocksLight: false },
    ])
    .filter(({ bars }) => bars.length > 0);
}

export function inOrderOf(walls: Wall[], parts: WoodenPart[]): WoodenPart[] {
  const byWall = Map.groupBy(parts, ({ wall }) => wall);
  return walls.flatMap((wall) => byWall.get(wall) ?? []);
}

export function joinWoodwork(walls: Wall[], parts: WoodenPart[]): { shape: BufferGeometry; draw: DrawRise } {
  const boxes = parts.flatMap(({ wall, bars }) => bars.map((bar) => barShape(wall, bar)));
  const shape = mergeGeometries(boxes);
  for (const box of boxes) {
    box.dispose();
  }
  const colors = new Float32Array(boxes.length * CORNERS_PER_BAR * 3).fill(1);
  shape.setAttribute("color", new BufferAttribute(colors, 3));
  setPatches(
    shape,
    furniturePatches(
      shape,
      parts.flatMap((part) => piecesIn(part)),
    ),
  );
  const byWall = Map.groupBy(parts, ({ wall }) => wall);
  const barsByWall = walls.map((wall) => ({ wall, blocks: (byWall.get(wall) ?? []).flatMap(({ bars }) => bars) }));
  return { shape, draw: layFlat(shape, barsByWall) };
}

export function paintWoodwork(
  shape: BufferGeometry,
  parts: WoodenPart[],
  coats: Coat[],
  preview: Preview | null,
): void {
  const colors = shape.getAttribute("color");
  let corner = 0;
  for (const part of parts) {
    const { r: red, g: green, b: blue } = colorOf(part, coats, preview);
    const end = corner + part.bars.length * CORNERS_PER_BAR;
    for (; corner < end; corner++) {
      colors.setXYZ(corner, red, green, blue);
    }
  }
  colors.needsUpdate = true;
}

export function woodworkAt(parts: WoodenPart[], triangle: number): PaintTarget | null {
  const owners = parts.flatMap(({ target, bars }) => bars.map(() => target));
  return owners[Math.floor(triangle / TRIANGLES_PER_BAR)] ?? null;
}

function colorOf({ target: { at }, color, isPainted }: WoodenPart, coats: Coat[], preview: Preview | null): Color {
  if (!isPainted) {
    return new Color(color);
  }
  const laid = colorAt(coats, at) === null ? [{ ...at, color }] : coats;
  return mixPaint(at, laid, preview?.color === null ? { ...preview, color } : preview);
}

function piecesIn({ wall, bars, blocksLight, hasLips = false }: WoodenPart): PieceInShape[] {
  const byTurn = Map.groupBy(bars, ({ turn = 0 }) => turn);
  return [...byTurn].map(([turn, turned]) => ({
    angle: turn + placePiece(wall, { from: 0, to: 0, bottom: 0, top: 0 }).angle,
    corners: turned.length * TRIANGLES_PER_BAR * 3,
    blocksLight,
    hasLips,
  }));
}

function barShape(wall: Wall, bar: FrameBar): BufferGeometry {
  const { aside = 0, turn = 0, tilt = 0 } = bar;
  const { position, angle } = placePiece(wall, bar);
  return new BoxGeometry(bar.to - bar.from, bar.top - bar.bottom, bar.depth, 1, 1, HALVES)
    .rotateX(tilt)
    .rotateY(turn)
    .translate(0, 0, aside)
    .rotateY(angle)
    .translate(...position);
}
