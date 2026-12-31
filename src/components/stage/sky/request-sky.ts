import type { Camera } from "three";
import type { WebGPURenderer } from "three/webgpu";

import type { Sky } from "./sky.ts";

type SkyRequest = { gl: WebGPURenderer; camera: Camera; signal: AbortSignal };

export async function requestSky({ gl, camera, signal }: SkyRequest): Promise<Sky | null> {
  try {
    const { loadSky } = await import("./load-sky.ts");
    const sky = await loadSky(gl, camera, signal);
    if (signal.aborted) {
      sky.dispose();
      return null;
    }
    return sky;
  } catch (error) {
    if (!signal.aborted) {
      console.warn("The sky stays plain, because the real one couldn't be made.", error);
    }
    return null;
  }
}
