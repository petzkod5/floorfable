import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import { env, execPath } from "node:process";

export type Settings = Record<string, string>;

export function startNode(command: string[], settings: Settings): ChildProcess {
  return spawn(execPath, command, { stdio: "inherit", env: { ...env, ...settings } });
}

export async function untilOver(child: ChildProcess): Promise<void> {
  if (child.exitCode === null && child.signalCode === null) {
    await once(child, "exit");
  }
}
