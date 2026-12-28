import { itemAt } from "../../item-at.ts";
import { boundsOf } from "../mesh/mesh.ts";
import type { Mesh, TexturePoint } from "../mesh/mesh.ts";
import { leanBy, lengthOf, turnBy } from "../mesh/vector.ts";
import { rangeOf } from "../tally.ts";
import { CHANNELS, MARGIN } from "./view.ts";
import type { View } from "./view.ts";

export type Camera = { azimuth: number; elevation: number; distance: number };
export type Texture = { side: number; pixels: Buffer };

type Spot = { x: number; y: number; depth: number; onTexture: TexturePoint };
type Corners = readonly [Spot, Spot, Spot];
type Range = ReturnType<typeof rangeOf>;
type Canvas = View & { depths: Float32Array };

const TEXTURE_CHANNELS = 3;

export function render(mesh: Mesh, camera: Camera, texture: Texture, side: number): View {
  const spots = project(mesh, camera, side);
  const pixels = Buffer.alloc(side * side * CHANNELS);
  const canvas: Canvas = { side, pixels, depths: new Float32Array(side * side).fill(Infinity) };
  for (const [first, second, third] of mesh.triangles) {
    fill(canvas, [itemAt(spots, first), itemAt(spots, second), itemAt(spots, third)], texture);
  }
  return { side, pixels };
}

function project(mesh: Mesh, { azimuth, elevation, distance }: Camera, side: number): Spot[] {
  const { size } = boundsOf(mesh);
  const away = distance * lengthOf(size);
  const [turn, lean] = [turnBy(-azimuth), leanBy(elevation)];
  const spots = mesh.vertices.map(({ point, onTexture }) => {
    const { x, y, z } = lean(turn(point));
    const depth = away - z;
    return { x: x / depth, y: -y / depth, depth, onTexture };
  });
  return fitInside(spots, side);
}

function fitInside(spots: readonly Spot[], side: number): Spot[] {
  const across = rangeOf(spots.map(({ x }) => x));
  const down = rangeOf(spots.map(({ y }) => y));
  const zoom = (side * (1 - 2 * MARGIN)) / Math.max(across.to - across.from, down.to - down.from);
  const [middleX, middleY] = [(across.from + across.to) / 2, (down.from + down.to) / 2];
  return spots.map(({ x, y, ...rest }) => ({
    ...rest,
    x: (x - middleX) * zoom + side / 2,
    y: (y - middleY) * zoom + side / 2,
  }));
}

function fill(canvas: Canvas, corners: Corners, texture: Texture): void {
  const [first, second, third] = corners;
  const area = edge(first, second, third.x, third.y);
  if (area === 0) {
    return;
  }
  const columns = pixelsBetween(corners.map(({ x }) => x));
  const rows = pixelsBetween(corners.map(({ y }) => y));
  for (let row = rows.from; row <= rows.to; row++) {
    for (let column = columns.from; column <= columns.to; column++) {
      const [x, y] = [column + 0.5, row + 0.5];
      const one = edge(second, third, x, y) / area;
      const two = edge(third, first, x, y) / area;
      paint(canvas, row * canvas.side + column, mix(corners, [one, two, 1 - one - two]), texture);
    }
  }
}

function pixelsBetween(values: readonly number[]): Range {
  return { from: Math.ceil(Math.min(...values) - 0.5), to: Math.floor(Math.max(...values) - 0.5) };
}

function edge(start: Spot, end: Spot, x: number, y: number): number {
  return (end.x - start.x) * (y - start.y) - (end.y - start.y) * (x - start.x);
}

function mix([first, second, third]: Corners, [one, two, three]: readonly [number, number, number]): Spot | null {
  if (one < 0 || two < 0 || three < 0) {
    return null;
  }
  return {
    x: 0,
    y: 0,
    depth: first.depth * one + second.depth * two + third.depth * three,
    onTexture: {
      x: first.onTexture.x * one + second.onTexture.x * two + third.onTexture.x * three,
      y: first.onTexture.y * one + second.onTexture.y * two + third.onTexture.y * three,
    },
  };
}

function paint({ depths, pixels }: Canvas, index: number, spot: Spot | null, texture: Texture): void {
  if (spot === null || spot.depth >= (depths[index] ?? 0)) {
    return;
  }
  depths[index] = spot.depth;
  const place = placeOnTexture(spot.onTexture, texture.side) * TEXTURE_CHANNELS;
  texture.pixels.copy(pixels, index * CHANNELS, place, place + TEXTURE_CHANNELS);
  pixels.writeUInt8(255, index * CHANNELS + 3);
}

function placeOnTexture({ x, y }: TexturePoint, side: number): number {
  return clampTo(y * side, side) * side + clampTo(x * side, side);
}

function clampTo(value: number, side: number): number {
  return Math.min(side - 1, Math.max(0, Math.floor(value)));
}
