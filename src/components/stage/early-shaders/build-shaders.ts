import { HalfFloatType, RenderTarget } from "three";

import { createSmoothTargetWithDepth } from "../effects/light-target.ts";
import { compileEarly } from "./compile-early.ts";
import type { Compilation } from "./compile-early.ts";

type Shaders = Omit<Compilation, "target">;

export async function buildForView(shaders: Shaders): Promise<void> {
  await compileEarly({ ...shaders, target: createSmoothTargetWithDepth().target });
}

export async function buildForFloorMirror(shaders: Shaders): Promise<void> {
  await compileEarly({ ...shaders, target: new RenderTarget(1, 1, { type: HalfFloatType }) });
}
