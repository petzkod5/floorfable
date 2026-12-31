import type { Vector } from "./mesh/vector.ts";

export type Brief = { picture: Buffer; size: Vector; seed: number; signal: AbortSignal };

export type Generated = {
  shape: Buffer;
  texture: Buffer;
  cutout: Buffer;
  version: string;
  seed: number;
  settings: Readonly<Record<string, unknown>>;
};

export type Pose = "as-photographed" | "facing-front";

export type Generator = {
  name: string;
  pose: Pose;
  checkReady: (signal: AbortSignal) => Promise<void>;
  generate: (brief: Brief) => Promise<Generated>;
  unload: () => Promise<void>;
};
