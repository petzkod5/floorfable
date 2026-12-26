import type { PerspectiveCamera, Scene } from "three";
import { WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import { CustomToneMapping, WebGPURenderer } from "three/webgpu";

import { filmCurve } from "../effects/film-color.ts";
import { createDenoiser } from "./denoiser.ts";

export type PhotoProgress = { isVisible: boolean; share: number };
export type Darkroom = {
  device: GPUDevice;
  canvas: HTMLCanvasElement;
  view: { width: number; height: number; ratio: number };
  cancelled: AbortSignal;
  enough: AbortSignal;
  onProgress: (progress: PhotoProgress) => void;
};
type Shot = { scene: Scene; camera: PerspectiveCamera; exposure: number };

const SAMPLES = 64;
const SAMPLES_WITHOUT_DENOISER = 600;
const FEWEST_SAMPLES = 4;
const BOUNCES = 8;

export async function developPhoto({ scene, camera, exposure }: Shot, darkroom: Darkroom): Promise<Blob> {
  const renderer = createRenderer(darkroom, exposure);
  try {
    await renderer.init();
    darkroom.cancelled.throwIfAborted();
    const tracer = createTracer(renderer);
    const denoiser = createDenoiser(darkroom.device, (reason) => {
      console.warn("The photo can't be denoised, so it takes more samples.", reason);
      tracer.setDenoiser(null);
      tracer.maxSamples = SAMPLES_WITHOUT_DENOISER;
    });
    try {
      tracer.setDenoiser(denoiser);
      await tracer.setScene(scene, camera);
      await Promise.race([untilSharp(tracer, darkroom), failWhenLost(darkroom.device)]);
      return await saveCanvas(darkroom.canvas);
    } finally {
      denoiser.reset();
      tracer.dispose();
    }
  } finally {
    await renderer.dispose();
  }
}

function createRenderer({ canvas, device, view }: Darkroom, exposure: number): WebGPURenderer {
  const renderer = new WebGPURenderer({ canvas, device, alpha: false, trackTimestamp: true });
  renderer.library.addToneMapping(filmCurve, CustomToneMapping);
  renderer.toneMapping = CustomToneMapping;
  renderer.toneMappingExposure = exposure;
  renderer.setPixelRatio(view.ratio);
  renderer.setSize(view.width, view.height, false);
  return renderer;
}

function createTracer(renderer: WebGPURenderer): WebGPUPathTracer {
  const tracer = new WebGPUPathTracer(renderer);
  tracer.maxSamples = SAMPLES;
  tracer.maxBounces = BOUNCES;
  tracer.dynamicLowRes = false;
  return tracer;
}

async function untilSharp(tracer: WebGPUPathTracer, { cancelled, enough, onProgress }: Darkroom): Promise<void> {
  const { promise, resolve, reject } = Promise.withResolvers<null>();
  tracer.addEventListener("progress", ({ stage, progress, samples }) => {
    if (stage === "denoising") {
      onProgress({ isVisible: true, share: 1 });
      return;
    }
    const everywhere = stage === "rendering" && samples ? samples.min : 0;
    onProgress({ isVisible: everywhere >= 1, share: progress ?? 0 });
    if (enough.aborted && everywhere >= FEWEST_SAMPLES && everywhere < tracer.maxSamples) {
      tracer.maxSamples = everywhere;
    }
  });

  function drawNext(): void {
    try {
      cancelled.throwIfAborted();
      tracer.renderSample();
    } catch (error) {
      reject(error);
      return;
    }
    if (tracer.complete) {
      resolve(null);
    } else {
      requestAnimationFrame(drawNext);
    }
  }

  requestAnimationFrame(drawNext);
  await promise;
}

async function failWhenLost(device: GPUDevice): Promise<never> {
  const { message } = await device.lost;
  throw new Error(`The graphics card stopped: ${message}`);
}

async function saveCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  const { promise, resolve } = Promise.withResolvers<Blob | null>();
  canvas.toBlob(resolve, "image/png");
  const picture = await promise;
  if (!picture) {
    throw new Error("The browser couldn't save the photo.");
  }
  return picture;
}
