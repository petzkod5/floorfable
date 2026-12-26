export type Trouble = "unsupported" | "blocked" | "failed";
export type Graphics = {
  trouble: Trouble | null;
  isLoading: boolean;
  onShow: (isShown: boolean) => void;
  onFail: () => void;
  onTryAgain: () => void;
  onOpenPlan: (() => void) | null;
};

export function findTrouble(): Trouble {
  if (!("WebGL2RenderingContext" in globalThis || "gpu" in navigator)) {
    return "unsupported";
  }
  return canDraw() ? "failed" : "blocked";
}

function canDraw(): boolean {
  const context = document.createElement("canvas").getContext("webgl2");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return context !== null;
}
