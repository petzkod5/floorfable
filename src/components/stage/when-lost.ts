import type { RootState } from "@react-three/fiber";
import type { WebGPURenderer } from "three/webgpu";

import { asWebGpu } from "./create-renderer.ts";

export function whenLost({ gl, get }: RootState, onLost: () => void): void {
  const renderer = asWebGpu(gl);
  const device = deviceOf(renderer);
  if (device) {
    void waitForLoss(device, () => {
      if (get().internal.active) {
        onLost();
      }
    });
    return;
  }
  const stopDrawing = renderer.onDeviceLost.bind(renderer);
  renderer.onDeviceLost = (loss) => {
    stopDrawing(loss);
    onLost();
  };
}

async function waitForLoss({ lost }: GPUDevice, onLost: () => void): Promise<void> {
  const { reason, message } = await lost;
  console.info(`The graphics card is gone (${reason}). ${message}`);
  onLost();
}

function deviceOf({ backend }: WebGPURenderer): GPUDevice | null {
  return "device" in backend && backend.device instanceof GPUDevice ? backend.device : null;
}
