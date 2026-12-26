import { spawn } from "node:child_process";
import type { ChildProcessByStdio } from "node:child_process";
import { once } from "node:events";
import { env, execPath } from "node:process";
import { createInterface } from "node:readline";
import type { Readable, Writable } from "node:stream";
import { fileURLToPath } from "node:url";

type Keeper = ChildProcessByStdio<Writable, Readable, null>;

const KEEPER = fileURLToPath(new URL("../../scripts/keep-test-postgres.ts", import.meta.url));
let keeper: Keeper | null = null;

export async function setup(): Promise<void> {
  keeper = spawn(execPath, [KEEPER], { detached: true, stdio: ["pipe", "pipe", "inherit"] });
  env["TEST_POSTGRES_URL"] = await readAddress(keeper);
}

export async function teardown(): Promise<void> {
  if (keeper?.exitCode === null) {
    const exited = once(keeper, "exit");
    keeper.stdin.end();
    await exited;
  }
}

async function readAddress({ stdout }: Keeper): Promise<string> {
  for await (const line of createInterface(stdout)) {
    return line;
  }
  throw new Error("The database for tests didn't start.");
}
