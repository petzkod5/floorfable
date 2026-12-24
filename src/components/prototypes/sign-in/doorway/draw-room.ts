import { pale, SURFACES, toneOf, warm } from "./tones.ts";
import { DOOR, fillFace, isBehind, project, ROOM, strokePath } from "./view.ts";
import type { Spot, View } from "./view.ts";

type Stretch = { near: number; far: number; light: number };

const BOARD = 0.32;
const SKIRTING = 0.13;
const CASING = 0.09;

export function drawShell(view: View, stretch: Stretch): void {
  const { near, far, light } = stretch;
  const { halfWidth, height } = ROOM;
  const face = (from: Spot, to: Spot): Spot[] => [from, [from[0], from[1], far], [to[0], to[1], far], to];
  const lowLeft: Spot = [-halfWidth, 0, near];
  const lowRight: Spot = [halfWidth, 0, near];
  const highLeft: Spot = [-halfWidth, height, near];
  const highRight: Spot = [halfWidth, height, near];
  fillFace(view, face(highLeft, highRight), toneOf(SURFACES.ceiling, light));
  fillFace(view, face(lowLeft, lowRight), fadeDown(view, stretch));
  fillFace(view, face(lowLeft, highLeft), fadeAlong(view, stretch, -1));
  fillFace(view, face(lowRight, highRight), fadeAlong(view, stretch, 1));
  drawLines(view, stretch);
}

function fadeAlong(view: View, { near, far, light }: Stretch, side: 1 | -1): CanvasGradient {
  const [start] = project(view, [side * ROOM.halfWidth, 0, near]);
  const [end] = project(view, [side * ROOM.halfWidth, 0, far]);
  const gradient = view.context.createLinearGradient(start, 0, end, 0);
  gradient.addColorStop(0, toneOf(SURFACES.side, light, 0.72));
  gradient.addColorStop(1, toneOf(SURFACES.side, light, side === 1 ? 1.08 : 0.98));
  return gradient;
}

function fadeDown(view: View, { near, far, light }: Stretch): CanvasGradient {
  const [, start] = project(view, [0, 0, near]);
  const [, end] = project(view, [0, 0, far]);
  const gradient = view.context.createLinearGradient(0, start, 0, end);
  gradient.addColorStop(0, toneOf(SURFACES.floor, light, 0.8));
  gradient.addColorStop(1, toneOf(SURFACES.floor, light, 1.15));
  return gradient;
}

function drawLines(view: View, { near, far, light }: Stretch): void {
  const boards = Math.floor(ROOM.halfWidth / BOARD);
  for (let board = -boards; board <= boards; board += 1) {
    strokePath(
      view,
      [
        [board * BOARD, 0, near],
        [board * BOARD, 0, far],
      ],
      `rgb(0 0 0 / ${0.16 + 0.06 * light})`,
    );
  }
  for (const side of [-1, 1]) {
    strokePath(
      view,
      [
        [side * ROOM.halfWidth, SKIRTING, near],
        [side * ROOM.halfWidth, SKIRTING, far],
      ],
      pale(0.09),
    );
  }
}

export function drawSpill(view: View, partition: number, light: number): void {
  const from = partition - ROOM.wall / 2;
  const to = from - 2.4;
  if (isBehind(view, from)) {
    return;
  }
  const [, top] = project(view, [0, 0, from]);
  const [, bottom] = project(view, [0, 0, to]);
  const gradient = view.context.createLinearGradient(0, top, 0, Math.min(bottom, view.height * 1.4));
  gradient.addColorStop(0, warm(0.34 * light));
  gradient.addColorStop(0.45, warm(0.11 * light));
  gradient.addColorStop(1, warm(0));
  const { halfWidth } = DOOR;
  fillFace(
    view,
    [
      [-halfWidth, 0, from],
      [halfWidth, 0, from],
      [halfWidth + 0.8, 0, to],
      [-halfWidth - 0.8, 0, to],
    ],
    gradient,
  );
}

export function drawPartition(view: View, partition: number, lightBefore: number, lightBehind: number): void {
  const front = partition - ROOM.wall / 2;
  if (isBehind(view, front)) {
    return;
  }
  drawReveals(view, partition, lightBehind);
  drawEndWall(view, front, lightBefore);
  drawCasing(view, front, lightBefore);
}

function drawReveals(view: View, partition: number, light: number): void {
  const front = partition - ROOM.wall / 2;
  const back = partition + ROOM.wall / 2;
  const { halfWidth, height } = DOOR;
  fillFace(
    view,
    [
      [-halfWidth, 0, front],
      [halfWidth, 0, front],
      [halfWidth, 0, back],
      [-halfWidth, 0, back],
    ],
    toneOf(SURFACES.floor, light, 1.12),
  );
  for (const side of [-1, 1]) {
    const x = side * halfWidth;
    fillFace(
      view,
      [
        [x, 0, front],
        [x, height, front],
        [x, height, back],
        [x, 0, back],
      ],
      toneOf(SURFACES.reveal, light),
    );
  }
  fillFace(
    view,
    [
      [-halfWidth, height, front],
      [halfWidth, height, front],
      [halfWidth, height, back],
      [-halfWidth, height, back],
    ],
    toneOf(SURFACES.reveal, light, 0.82),
  );
}

function drawEndWall(view: View, front: number, light: number): void {
  const { context } = view;
  const [left, top] = project(view, [-ROOM.halfWidth, ROOM.height, front]);
  const [right, bottom] = project(view, [ROOM.halfWidth, 0, front]);
  const [doorLeft, doorTop] = project(view, [-DOOR.halfWidth, DOOR.height, front]);
  const [doorRight] = project(view, [DOOR.halfWidth, 0, front]);
  const gradient = context.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, toneOf(SURFACES.end, light, 1.04));
  gradient.addColorStop(1, toneOf(SURFACES.end, light, 0.84));
  context.beginPath();
  context.rect(left, top, right - left, bottom - top);
  context.rect(doorLeft, doorTop, doorRight - doorLeft, bottom - doorTop);
  context.fillStyle = gradient;
  context.fill("evenodd");
  for (const side of [-1, 1]) {
    strokePath(
      view,
      [
        [side * ROOM.halfWidth, SKIRTING, front],
        [side * (DOOR.halfWidth + CASING), SKIRTING, front],
      ],
      pale(0.1),
    );
  }
}

function drawCasing(view: View, front: number, light: number): void {
  const inside = DOOR.halfWidth;
  const outside = inside + CASING;
  const top = DOOR.height;
  fillFace(
    view,
    [
      [-outside, 0, front],
      [-outside, top + CASING, front],
      [outside, top + CASING, front],
      [outside, 0, front],
      [inside, 0, front],
      [inside, top, front],
      [-inside, top, front],
      [-inside, 0, front],
    ],
    toneOf(SURFACES.trim, light),
  );
}
