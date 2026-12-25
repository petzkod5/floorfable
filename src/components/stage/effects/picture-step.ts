import { NoBlending } from "three";
import type { Blending, RenderTarget } from "three";
import { mrt } from "three/tsl";
import { NodeMaterial, QuadMesh } from "three/webgpu";
import type { Node, WebGPURenderer } from "three/webgpu";

type NamedOutputs = Record<string, Node>;
type StepOptions = { outputs?: NamedOutputs; blending?: Blending };

export class PictureStep {
  private readonly sheet: QuadMesh;
  private readonly material = new NodeMaterial();

  constructor(output: Node | null, { outputs, blending = NoBlending }: StepOptions = {}) {
    this.material.fragmentNode = output;
    this.material.mrtNode = outputs ? mrt(outputs) : null;
    this.material.blending = blending;
    this.material.transparent = blending !== NoBlending;
    this.material.depthTest = false;
    this.material.depthWrite = false;
    this.sheet = new QuadMesh(this.material);
  }

  draw(renderer: WebGPURenderer, target: RenderTarget): void {
    renderer.setRenderTarget(target);
    this.sheet.render(renderer);
  }

  drawOver(renderer: WebGPURenderer, target: RenderTarget): void {
    const { autoClear } = renderer;
    renderer.autoClear = false;
    try {
      this.draw(renderer, target);
    } finally {
      renderer.autoClear = autoClear;
    }
  }

  dispose(): void {
    this.material.dispose();
  }
}

export function halfSize(size: number): number {
  return Math.ceil(size / 2);
}
