export async function requestGpu(): Promise<GPUDevice | null> {
  if (!("gpu" in navigator)) {
    return null;
  }
  try {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter || adapter.info.isFallbackAdapter) {
      return null;
    }
    return await adapter.requestDevice({ requiredFeatures: findFeatures(adapter) });
  } catch {
    return null;
  }
}

function findFeatures({ features }: GPUAdapter): GPUFeatureName[] {
  return (["timestamp-query"] as const).filter((feature) => features.has(feature));
}
