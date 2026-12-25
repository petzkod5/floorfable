import { vec4 } from "three/tsl";
import { RenderPipeline } from "three/webgpu";
import type { Node, WebGPURenderer } from "three/webgpu";

export class FinishedPicture {
  private readonly renderer: WebGPURenderer;
  private readonly pipeline: RenderPipeline;

  constructor(renderer: WebGPURenderer, shown: Node<"vec3">) {
    this.renderer = renderer;
    this.pipeline = new RenderPipeline(renderer, vec4(shown, 1));
    this.pipeline.outputColorTransform = false;
  }

  draw(): void {
    this.renderer.setRenderTarget(null);
    this.pipeline.render();
  }

  dispose(): void {
    this.pipeline.dispose();
  }
}
