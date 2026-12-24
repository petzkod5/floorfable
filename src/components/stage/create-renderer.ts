import { WebGPURenderer } from "three/webgpu";

type Drawable = { canvas: EventTarget };

const PREFERENCE = "high-performance";

export async function createRenderer({ canvas }: Drawable): Promise<WebGPURenderer> {
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new TypeError("The stage draws on a canvas in the page.");
  }
  const forceWebGL = !(await hasGraphicsCard());
  const renderer = new WebGPURenderer({
    canvas,
    forceWebGL,
    antialias: false,
    depth: false,
    powerPreference: PREFERENCE,
  });
  await renderer.init();
  return renderer;
}

export function asWebGpu(renderer: unknown): WebGPURenderer {
  if (!(renderer instanceof WebGPURenderer)) {
    throw new TypeError("The stage always draws with a WebGPURenderer.");
  }
  return renderer;
}

export function whenLost(renderer: WebGPURenderer, startAgain: () => void): void {
  const stopDrawing = renderer.onDeviceLost.bind(renderer);
  renderer.onDeviceLost = (loss) => {
    stopDrawing(loss);
    startAgain();
  };
}

async function hasGraphicsCard(): Promise<boolean> {
  if (!("gpu" in navigator)) {
    return false;
  }
  try {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: PREFERENCE });
    return adapter !== null && !adapter.info.isFallbackAdapter;
  } catch {
    return false;
  }
}
