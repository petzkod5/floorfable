import { loadDenoiser } from "oidn-webgpu";
import type { Denoiser, GPUImageDataOutput } from "oidn-webgpu";
import { OIDNDenoiser } from "three-gpu-pathtracer/webgpu";

import { DENOISER_URL, readDenoiserWeights } from "../../../lib/denoiser-weights.ts";
import { restoreRelief } from "./relief.ts";
import type { Images } from "./relief.ts";

type Pass = Images & {
  progress: (...step: [output: GPUImageDataOutput, data: null, region: null, index: number, count: number]) => void;
  done: (output: GPUImageDataOutput) => void;
};
type OnFail = (reason: unknown) => void;

export function createDenoiser(device: GPUDevice, onFail: OnFail): OIDNDenoiser {
  const loading = load(device);
  void Promise.allSettled([loading]);
  const denoiser = new OIDNDenoiser({
    auxWeightsUrl: DENOISER_URL,
    initUNetFromURL: async () => asNetwork(await loading, onFail),
  });
  denoiser.addEventListener("error", ({ error }) => onFail(error));
  return denoiser;
}

async function load(device: GPUDevice): Promise<Denoiser> {
  const response = await fetch(DENOISER_URL);
  if (!response.ok) {
    throw new Error(`The denoiser couldn't be downloaded (${response.status}).`);
  }
  return loadDenoiser(readDenoiserWeights(await response.json()), { device, hdr: true });
}

function asNetwork(
  network: Denoiser,
  onFail: OnFail,
): { tileExecute: (pass: Pass) => () => void; dispose: () => void } {
  return {
    tileExecute: (pass) => {
      const cancel = new AbortController();
      void run(network, pass, { signal: cancel.signal, onFail });
      return () => cancel.abort();
    },
    dispose: () => network.dispose(),
  };
}

async function run(
  network: Denoiser,
  { color, albedo, normal, progress, done }: Pass,
  { signal, onFail }: { signal: AbortSignal; onFail: OnFail },
): Promise<void> {
  const images = { color, albedo, normal };
  try {
    const { output } = await network.denoise(images, {
      signal,
      scheduling: "animation-frame",
      progress: ({ output: soFar, index, count }) => progress(soFar, null, null, index, count),
    });
    const restored = await restoreRelief(network.getDevice(), images, output, signal);
    progress(restored, null, null, 0, 1);
    done(restored);
  } catch (error) {
    if (!signal.aborted) {
      onFail(error);
    }
  }
}
