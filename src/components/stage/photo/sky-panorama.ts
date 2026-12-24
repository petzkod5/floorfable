import { DataTexture, Fog, HalfFloatType, LinearFilter, Mesh, RenderTarget, RGBAFormat } from "three";
import type { Scene } from "three";
import { cos, sin, uv, vec3, vec4 } from "three/tsl";
import type { Node, WebGPURenderer } from "three/webgpu";

import { PictureStep } from "../effects/picture-step.ts";
import { SkyMaterial } from "../sky/sky-material.ts";
import { skyColor } from "../sky/sky-shaders.ts";
import type { SkySource } from "../sky/sky-shaders.ts";
import type { Fade } from "./photo-ground.ts";

const WIDTH = 4096;
const HEIGHT = WIDTH / 2;
const BEYOND_THE_HOME = 1e5;

export function findSky(scene: Scene): SkyMaterial | null {
  let sky: SkyMaterial | null = null;
  scene.traverseVisible((thing) => {
    if (thing instanceof Mesh && thing.material instanceof SkyMaterial) {
      sky ??= thing.material;
    }
  });
  return sky;
}

export function findFade({ fog }: Scene, sky: SkyMaterial | null): Fade | null {
  if (!(fog instanceof Fog)) {
    return null;
  }
  if (fog.far < BEYOND_THE_HOME) {
    return { near: fog.near, far: fog.far };
  }
  const fade = sky?.source.inputs.fade.value;
  return fade ? { near: fade.x, far: fade.y } : null;
}

export async function drawPanorama(renderer: WebGPURenderer, { source }: SkyMaterial): Promise<DataTexture> {
  const panorama = new DataTexture(await readDrawing(renderer, source), WIDTH, HEIGHT, RGBAFormat, HalfFloatType);
  panorama.minFilter = LinearFilter;
  panorama.magFilter = LinearFilter;
  panorama.needsUpdate = true;
  return panorama;
}

async function readDrawing(renderer: WebGPURenderer, source: SkySource): Promise<Uint16Array<ArrayBuffer>> {
  const target = new RenderTarget(WIDTH, HEIGHT, { type: HalfFloatType, depthBuffer: false });
  const step = new PictureStep(vec4(skyColor(source, wayAround()), 1));
  const previous = renderer.getRenderTarget();
  try {
    step.draw(renderer, target);
    renderer.setRenderTarget(previous);
    const numbers = await renderer.readRenderTargetPixelsAsync(target, 0, 0, WIDTH, HEIGHT);
    return Uint16Array.from(numbers);
  } finally {
    renderer.setRenderTarget(previous);
    target.dispose();
    step.dispose();
  }
}

function wayAround(): Node<"vec3"> {
  const around = uv().x.mul(2).sub(1).mul(Math.PI);
  const down = uv().y.oneMinus().mul(Math.PI);
  return vec3(sin(down).mul(cos(around)), cos(down), sin(down).mul(sin(around)));
}
