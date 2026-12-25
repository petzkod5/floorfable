import { BoxGeometry, BufferAttribute } from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Wall } from "../../lib/plan/model.ts";
import type { Coat, PaintTarget } from "../../lib/plan/paint/coats.ts";
import { onStorey } from "../../lib/plan/paint/coats.ts";
import { framesIn } from "../../lib/plan/paint/frames.ts";
import { windowFrame } from "../../lib/plan/window-frames.ts";
import type { FrameBar } from "../../lib/plan/window-frames.ts";
import { mixPaint } from "./edit/preview.ts";
import type { Preview } from "./edit/preview.ts";
import { furniturePatches } from "./indoor-light/furniture-patches.ts";
import { setPatches } from "./indoor-light/patches.ts";
import { layFlat } from "./rising-walls.ts";
import type { DrawRise } from "./rising-walls.ts";
import { placePiece } from "./wall-geometry.ts";

export type FramedWindow = { wall: Wall; target: PaintTarget; bars: FrameBar[] };

const CORNERS_PER_BAR = 24;
const TRIANGLES_PER_BAR = 12;

export function framedWindows(walls: Wall[], storey: number): FramedWindow[] {
  return walls.flatMap((wall) =>
    framesIn(wall)
      .filter(({ opening }) => opening.kind === "window")
      .map((frame) => ({ wall, target: onStorey(frame, storey), bars: windowFrame(wall, frame.opening) })),
  );
}

export function frameWindows(walls: Wall[], windows: FramedWindow[]): { shape: BufferGeometry; draw: DrawRise } {
  const boxes = windows.flatMap(({ wall, bars }) => bars.map((bar) => barShape(wall, bar)));
  const shape = mergeGeometries(boxes);
  for (const box of boxes) {
    box.dispose();
  }
  const colors = new Float32Array(boxes.length * CORNERS_PER_BAR * 3).fill(1);
  shape.setAttribute("color", new BufferAttribute(colors, 3));
  const pieces = windows.map(({ wall, bars }) => ({
    angle: bars[0] ? placePiece(wall, bars[0]).angle : 0,
    corners: bars.length * TRIANGLES_PER_BAR * 3,
  }));
  setPatches(shape, furniturePatches(shape, pieces));
  const barsByWall = walls.map((wall) => ({
    wall,
    blocks: windows.filter((framed) => framed.wall === wall).flatMap(({ bars }) => bars),
  }));
  return { shape, draw: layFlat(shape, barsByWall) };
}

export function paintFrames(
  shape: BufferGeometry,
  windows: FramedWindow[],
  coats: Coat[],
  preview: Preview | null,
): void {
  const colors = shape.getAttribute("color");
  let corner = 0;
  for (const { target, bars } of windows) {
    const { r: red, g: green, b: blue } = mixPaint(target.at, coats, preview);
    const end = corner + bars.length * CORNERS_PER_BAR;
    for (; corner < end; corner++) {
      colors.setXYZ(corner, red, green, blue);
    }
  }
  colors.needsUpdate = true;
}

export function frameAt(windows: FramedWindow[], triangle: number): PaintTarget | null {
  const owners = windows.flatMap(({ target, bars }) => bars.map(() => target));
  return owners[Math.floor(triangle / TRIANGLES_PER_BAR)] ?? null;
}

function barShape(wall: Wall, bar: FrameBar): BufferGeometry {
  const { position, angle } = placePiece(wall, bar);
  return new BoxGeometry(bar.to - bar.from, bar.top - bar.bottom, bar.depth).rotateY(angle).translate(...position);
}
