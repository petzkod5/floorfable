import { setTimeout as pause } from "node:timers/promises";

import type { OpenHome } from "./visit-home.ts";

export type Key = { code: string; key: string };

const KEY_REPEAT_MS = 50;

export function holdKey({ devTools, session }: OpenHome, key: Key): () => Promise<void> {
  const timer = setInterval(() => {
    const press = devTools.ask("Input.dispatchKeyEvent", { type: "keyDown", ...key }, session);
    void devTools.failNextAskIfFails(press);
  }, KEY_REPEAT_MS);
  return async () => {
    clearInterval(timer);
    await devTools.ask("Input.dispatchKeyEvent", { type: "keyUp", ...key }, session);
  };
}

export async function pressKey(
  { devTools, session }: OpenHome,
  key: Key,
  whileDown = async (): Promise<void> => pause(KEY_REPEAT_MS),
): Promise<void> {
  await devTools.ask("Input.dispatchKeyEvent", { type: "keyDown", ...key }, session);
  await whileDown();
  await devTools.ask("Input.dispatchKeyEvent", { type: "keyUp", ...key }, session);
}
