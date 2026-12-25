export async function requestGpu(): Promise<GPUDevice | null> {
  if (!("gpu" in navigator)) {
    return null;
  }
  try {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter || adapter.info.isFallbackAdapter) {
      return null;
    }
    const { maxBufferSize, maxStorageBufferBindingSize } = adapter.limits;
    return await adapter.requestDevice({
      requiredFeatures: findFeatures(adapter),
      requiredLimits: { maxBufferSize, maxStorageBufferBindingSize },
    });
  } catch {
    return null;
  }
}

function findFeatures({ features }: GPUAdapter): GPUFeatureName[] {
  return (["timestamp-query"] as const).filter((feature) => features.has(feature));
}
