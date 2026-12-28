import { once } from "node:events";
import { createServer } from "node:net";
import type { Server } from "node:net";
import { setTimeout as pause } from "node:timers/promises";

import { checkDocker, startContainers } from "./docker.ts";
import { areAnswering } from "./servers.ts";

const TURN_PORT = 15_431;
const NEXT_LOOK_MS = 300;
const START_MS = 60_000;

export async function startServers(): Promise<void> {
  if (await areAnswering()) {
    return;
  }
  checkDocker();
  const turn = await takeTurn();
  if (!turn) {
    console.info(`Another checkout is starting Postgres and RustFS. Waiting for it to free port ${TURN_PORT}.`);
  }
  await startInTurn(turn);
}

async function startInTurn(turn: Server | null): Promise<void> {
  if (!turn) {
    await pause(NEXT_LOOK_MS);
    await startInTurn(await takeTurn());
    return;
  }
  try {
    if (!(await areAnswering())) {
      console.info("Starting Postgres and RustFS in Docker.");
      startContainers();
      await waitForAnswers(Date.now() + START_MS);
    }
  } finally {
    turn.close();
  }
}

async function takeTurn(): Promise<Server | null> {
  const turn = createServer();
  try {
    await once(turn.listen(TURN_PORT, "127.0.0.1"), "listening");
    return turn;
  } catch (error) {
    if (isPortTaken(error)) {
      return null;
    }
    throw error;
  }
}

function isPortTaken(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "EADDRINUSE";
}

async function waitForAnswers(deadline: number): Promise<void> {
  if (await areAnswering()) {
    return;
  }
  if (Date.now() > deadline) {
    throw new Error(
      'Postgres and RustFS were started but don\'t answer. To see why, run "docker compose --file docker-compose.dev.yml logs".',
    );
  }
  await pause(NEXT_LOOK_MS);
  await waitForAnswers(deadline);
}
