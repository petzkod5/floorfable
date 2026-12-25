import type { WebGPURenderer } from "three/webgpu";

const lastTurns = new WeakMap<WebGPURenderer, Promise<void>>();

export async function takeTurn(renderer: WebGPURenderer, act: () => Promise<void> | void): Promise<void> {
  const turn = actAfter(lastTurns.get(renderer), act);
  lastTurns.set(renderer, turn);
  await turn;
}

async function actAfter(lastTurn: Promise<void> | undefined, act: () => Promise<void> | void): Promise<void> {
  await Promise.allSettled([lastTurn]);
  await act();
}
