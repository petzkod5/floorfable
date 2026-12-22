import { RepeatWrapping } from "three";
import type { Texture } from "three";

import type { RoomKind } from "../../lib/plan/schema.ts";
import { createCanvasTexture, TEXTURE_SIZE } from "./canvas-texture.ts";

const TILED_ROOMS = new Set<RoomKind>(["bathroom", "kitchen", "laundry"]);
const PLAIN_COLORS = new Map<RoomKind, string>([
  ["garage", "#b9bdb8"],
  ["outdoor", "#a9bf96"],
  ["closet", "#d9cdb8"],
]);
const BOARD_COLORS = ["#d3ab78", "#cba16d", "#d8b283", "#c99c66", "#d1a873", "#d6af7f"];
const BOARD_JOINT = "#a87f4f";
const GROUT = "#8fa9ae";
const TILE = "#c9d9db";
const JOINT_STAGGER = 97;

export function createSquareMeterOfFloor(kind: RoomKind): Texture {
  const texture = createCanvasTexture((context) => drawFloor(context, kind));
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
}

function drawFloor(context: CanvasRenderingContext2D, kind: RoomKind): void {
  const plainColor = PLAIN_COLORS.get(kind);
  if (plainColor !== undefined) {
    fillAll(context, plainColor);
  } else if (TILED_ROOMS.has(kind)) {
    drawTiles(context);
  } else {
    drawBoards(context);
  }
}

function fillAll(context: CanvasRenderingContext2D, color: string): void {
  context.fillStyle = color;
  context.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
}

function drawTiles(context: CanvasRenderingContext2D): void {
  fillAll(context, GROUT);
  const size = TEXTURE_SIZE / 2;
  context.fillStyle = TILE;
  for (const x of [0, size]) {
    for (const y of [0, size]) {
      context.fillRect(x + 1, y + 1, size - 2, size - 2);
    }
  }
}

function drawBoards(context: CanvasRenderingContext2D): void {
  const board = TEXTURE_SIZE / BOARD_COLORS.length;
  for (const [index, color] of BOARD_COLORS.entries()) {
    context.fillStyle = color;
    context.fillRect(0, index * board, TEXTURE_SIZE, board);
    context.fillStyle = BOARD_JOINT;
    context.fillRect(0, index * board, TEXTURE_SIZE, 1);
    context.fillRect((index * JOINT_STAGGER) % TEXTURE_SIZE, index * board, 1, board);
  }
}
