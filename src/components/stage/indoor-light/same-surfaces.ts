import { itemAt } from "../../../lib/item-at.ts";
import type { Shapes } from "./home-tracer.ts";
import { hasSameContent } from "./same-content.ts";

const BYTES_IN_TRIANGLE = 36;
export const NOT_THERE = -1;

export function sameSurfaces(before: Shapes, now: Shapes): Int32Array<ArrayBuffer> {
  const known = new Map<string, number[]>();
  for (const [surface, shape] of shapesOf(before).entries()) {
    known.set(shape, [...(known.get(shape) ?? []), surface]);
  }
  return Int32Array.from(shapesOf(now), (shape, surface) => {
    const same = known.get(shape)?.shift() ?? NOT_THERE;
    const isSame = same !== NOT_THERE && hasSameContent(itemAt(before.surfaces, same), itemAt(now.surfaces, surface));
    return isSame ? same : NOT_THERE;
  });
}

function shapesOf({ corners, surfaceOf, surfaces }: Shapes): string[] {
  const reader = new TextDecoder("latin1");
  const bytes = new Uint8Array(corners.buffer, corners.byteOffset, corners.byteLength);
  let end = 0;
  return surfaces.map((_, surface) => {
    const start = end;
    while (surfaceOf[end] === surface) {
      end += 1;
    }
    return reader.decode(bytes.subarray(start * BYTES_IN_TRIANGLE, end * BYTES_IN_TRIANGLE));
  });
}
