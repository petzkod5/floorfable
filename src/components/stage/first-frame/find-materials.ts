import { Camera, Material, Scene, Texture, WebGLRenderer, WebGLRenderTarget } from "three";

const DEEPEST = 6;
const HOLD_NO_STEPS = [Camera, Scene, Texture, WebGLRenderer, WebGLRenderTarget];

export function findMaterials(owner: object): Set<Material> {
  const found = new Set<Material>();
  const visited = new Set<object>();

  function visit(thing: object, depth: number): void {
    if (isMaterial(thing)) {
      found.add(thing);
    } else if (depth < DEEPEST && !visited.has(thing) && !holdsNoSteps(thing)) {
      visited.add(thing);
      for (const part of partsOf(thing)) {
        visit(part, depth + 1);
      }
    }
  }

  visit(owner, 0);
  return found;
}

function isMaterial(thing: object): thing is Material {
  return thing instanceof Material;
}

function holdsNoSteps(thing: object): boolean {
  return HOLD_NO_STEPS.some((kind) => thing instanceof kind);
}

function partsOf(thing: object): object[] {
  const parts: unknown[] = Object.values(thing);
  return parts.filter((part) => typeof part === "object" && part !== null);
}
