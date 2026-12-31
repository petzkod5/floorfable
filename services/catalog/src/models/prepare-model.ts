import { createHash } from "node:crypto";

import type { DraftFiles } from "./check-files.ts";
import { checkFiles } from "./check-files.ts";
import type { Vector } from "./shape/affine.ts";
import { checkShape } from "./shape/check-shape.ts";
import { splitGlass } from "./shape/glass.ts";
import { readShape } from "./shape/read-shape.ts";
import { RefusedModelError } from "./shape/refused-model-error.ts";
import { sizeOf } from "./shape/shape.ts";
import { turnShape } from "./shape/turn-shape.ts";
import { writeShape } from "./shape/write-shape.ts";

type Wanted = { quarterTurns: number; glass: string | null; allowedSizes: readonly Vector[] };
type NamedFile = { name: string; body: Buffer };
export type PreparedModel = { shape: NamedFile; texture: NamedFile; size: Vector };

const MAX_BYTES = 2 * 1024 * 1024;

export async function prepareModel(
  draft: DraftFiles,
  { quarterTurns, glass, allowedSizes }: Wanted,
): Promise<PreparedModel> {
  assertLight(draft);
  await checkFiles(draft);
  const turned = turnShape(readShape(draft.shape), quarterTurns);
  checkShape(turned, allowedSizes);
  const files = { shape: writeShape(splitGlass(turned, glass)), texture: draft.texture };
  assertLight(files);
  return {
    shape: { name: `${hashOf(files.shape)}.glb`, body: files.shape },
    texture: { name: `${hashOf(files.texture)}.webp`, body: files.texture },
    size: sizeOf(turned),
  };
}

function assertLight({ shape, texture }: DraftFiles): void {
  if (shape.length + texture.length > MAX_BYTES) {
    throw new RefusedModelError("Its files are over 2 MB together.");
  }
}

function hashOf(body: Buffer): string {
  return createHash("sha256").update(body).digest("hex");
}
