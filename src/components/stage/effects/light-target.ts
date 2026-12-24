import { DepthTexture, HalfFloatType, RenderTarget, UnsignedIntType } from "three";
import type { RenderTargetOptions } from "three";

const SMOOTHING_SAMPLES = 4;

export function createSmoothTarget(options: RenderTargetOptions): RenderTarget {
  return new RenderTarget(1, 1, { ...options, samples: SMOOTHING_SAMPLES });
}

export function createSmoothTargetWithDepth(): { target: RenderTarget; depth: DepthTexture } {
  const depth = new DepthTexture(1, 1, UnsignedIntType);
  return { target: createSmoothTarget({ type: HalfFloatType, depthTexture: depth }), depth };
}
