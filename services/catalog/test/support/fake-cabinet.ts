import sharp from "sharp";

import type { Generated } from "../../src/modeller/generator.ts";
import type { Mesh, Triangle, Vertex } from "../../src/modeller/mesh/mesh.ts";
import type { Vector } from "../../src/modeller/mesh/vector.ts";
import { writeGlb } from "../../src/modeller/mesh/write-glb.ts";
import { render } from "../../src/modeller/photo/render.ts";

export const CABINET: Vector = { x: 2.134, y: 0.813, z: 0.914 };

const PHOTO_SIDE = 400;
const TEXTURE_SIDE = 64;
const FRONT_PLACE = 0.25;
const OTHER_PLACE = 0.75;

type Side = (across: number, up: number) => Vector;

const SIDES: readonly { normal: Vector; at: Side }[] = [
  { normal: { x: 0, y: 0, z: 1 }, at: (across, up) => ({ x: across, y: up, z: 1 }) },
  { normal: { x: 0, y: 0, z: -1 }, at: (across, up) => ({ x: across, y: up, z: -1 }) },
  { normal: { x: 1, y: 0, z: 0 }, at: (across, up) => ({ x: 1, y: up, z: across }) },
  { normal: { x: -1, y: 0, z: 0 }, at: (across, up) => ({ x: -1, y: up, z: across }) },
  { normal: { x: 0, y: 1, z: 0 }, at: (across, up) => ({ x: across, y: 1, z: up }) },
  { normal: { x: 0, y: -1, z: 0 }, at: (across, up) => ({ x: across, y: -1, z: up }) },
];

export function makeCabinet(steps = 4): Mesh {
  const places = Array.from({ length: steps + 1 }, (_, index) => (index / steps) * 2 - 1);
  const vertices = SIDES.flatMap(({ normal, at }) =>
    places.flatMap((up) =>
      places.map((across): Vertex => {
        const { x, y, z } = at(across, up);
        const point = { x: (x * CABINET.x) / 2, y: (y * CABINET.y) / 2, z: (z * CABINET.z) / 2 };
        return { point, normal, onTexture: { x: normal.z > 0 ? FRONT_PLACE : OTHER_PLACE, y: 0.5 } };
      }),
    ),
  );
  const perSide = places.length ** 2;
  const triangles = SIDES.flatMap((_, side) =>
    Array.from({ length: steps ** 2 }, (__, cell): Triangle[] => {
      const start = side * perSide + Math.floor(cell / steps) * places.length + (cell % steps);
      const above = start + places.length;
      return [
        [start, start + 1, above],
        [start + 1, above + 1, above],
      ];
    }).flat(),
  );
  return { vertices, triangles };
}

export function frontOf({ vertices }: Mesh): Vector[] {
  return vertices.filter(({ onTexture }) => onTexture.x < 0.5).map(({ normal }) => normal);
}

export async function photographCabinet(mesh = makeCabinet()): Promise<{ picture: Buffer; cutout: Buffer }> {
  const texture = { side: TEXTURE_SIDE, pixels: paint([200, 40, 30], [120, 90, 60]) };
  const { pixels } = render(mesh, { azimuth: 25, elevation: 12, distance: 2.2 }, texture, PHOTO_SIDE);
  const photo = sharp(pixels, { raw: { width: PHOTO_SIDE, height: PHOTO_SIDE, channels: 4 } });
  return {
    picture: await photo.clone().flatten({ background: "#ffffff" }).png().toBuffer(),
    cutout: await photo.clone().extractChannel(3).png().toBuffer(),
  };
}

export async function generateCabinet(cutout: Buffer, mesh = makeCabinet()): Promise<Generated> {
  const texture = await sharp(paint([200, 40, 30], [120, 90, 60]), {
    raw: { width: TEXTURE_SIDE, height: TEXTURE_SIDE, channels: 3 },
  })
    .png()
    .toBuffer();
  return { shape: writeGlb(mesh), texture, cutout, version: "fake", seed: 7, settings: { steps: 1 } };
}

function paint(front: readonly number[], others: readonly number[]): Buffer {
  const row = Array.from({ length: TEXTURE_SIDE }, (_, x) => (x < TEXTURE_SIDE / 2 ? front : others)).flat();
  return Buffer.from(Array.from({ length: TEXTURE_SIDE }, () => row).flat());
}
