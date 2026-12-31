import { env as processEnv } from "node:process";

import { findSetting, readNumber, requireSetting } from "../settings.ts";
import type { Env } from "../settings.ts";

type ModellerConfig = { catalogUrl: string; token: string; comfyUrl: string; batchSize: number };

export function loadModellerConfig(env: Env = processEnv): ModellerConfig {
  return {
    catalogUrl: readAddress(env, "CATALOG_URL", "http://127.0.0.1:4100"),
    token: requireSetting(env, "CATALOG_MODEL_TOKEN"),
    comfyUrl: readAddress(env, "COMFYUI_URL", "http://127.0.0.1:8188"),
    batchSize: Math.floor(readNumber(env, "MODELLER_BATCH", { fallback: 8, min: 1, max: 50 })),
  };
}

function readAddress(env: Env, name: string, fallback: string): string {
  const address = findSetting(env, name) ?? fallback;
  if (!/^https?:\/\//u.test(address) || !URL.canParse(address)) {
    throw new Error(`${name} must be a web address, such as ${fallback}, not "${address}".`);
  }
  return address.replace(/\/+$/u, "");
}
