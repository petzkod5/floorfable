import type { Node } from "three/webgpu";

const ROUNDING = 1e-6;

export function isSkyDepth(depth: Node<"float">): Node<"bool"> {
  return depth.greaterThan(1 - ROUNDING);
}
