import { setTimeout as pause } from "node:timers/promises";

import { pressKey } from "./keys.ts";
import { readLightClock } from "./light-clock.ts";
import { CABINET_TO_MOVE } from "./place-cabinets.ts";
import { savePicture, visitHome } from "./visit-home.ts";
import type { OpenHome, Visit } from "./visit-home.ts";

export type LightTimes = { firstMs: number; afterMoveMs: number };

export const BEFORE_THE_CABINET = {
  mode: "walk",
  storey: 0,
  place: { storey: 0, x: CABINET_TO_MOVE.x, y: 0, z: CABINET_TO_MOVE.z + 2, heading: 0 },
};

const WHEEL = { code: "KeyE", key: "e" };
const OUTWARD = { code: "ArrowUp", key: "ArrowUp" };
const TURN = { code: "ArrowRight", key: "ArrowRight" };
const PUT_DOWN = { code: "Enter", key: "Enter" };
const A_MOMENT_MS = 500;
const TURNING_MS = 150;
const NEXT_LOOK_MS = 250;
const PATIENCE_MS = 120_000;

export async function watchLight(visit: Visit): Promise<LightTimes> {
  return visitHome({ ...visit, picture: null }, async (home) => {
    const { asked, lit } = await readLightClock(home);
    const [askedAt] = asked;
    const [litAt] = lit;
    if (askedAt === undefined || litAt === undefined) {
      throw new Error("The rooms weren't lit yet. Give them longer with --settle.");
    }
    await moveCabinet(home);
    const afterMoveMs = await untilLitAgain(home, Date.now() + PATIENCE_MS);
    await pause(A_MOMENT_MS);
    if (visit.picture !== null) {
      await savePicture(home.devTools, home.session, visit.picture);
    }
    return { firstMs: litAt - askedAt, afterMoveMs };
  });
}

async function moveCabinet(home: OpenHome): Promise<void> {
  await pressKey(home, WHEEL, async () => {
    await pause(A_MOMENT_MS);
    await pressKey(home, OUTWARD);
    await pressKey(home, OUTWARD);
    await pause(A_MOMENT_MS);
  });
  await pause(A_MOMENT_MS);
  await pressKey(home, TURN, async () => pause(TURNING_MS));
  await pause(A_MOMENT_MS);
  await pressKey(home, PUT_DOWN);
}

async function untilLitAgain(home: OpenHome, deadline: number): Promise<number> {
  const { putDown, asked, lit } = await readLightClock(home);
  const askedAt = putDown === null ? undefined : asked.find((time) => time > putDown);
  const litAt = askedAt === undefined ? undefined : lit.find((time) => time > askedAt);
  if (putDown !== null && litAt !== undefined) {
    return litAt - putDown;
  }
  if (Date.now() > deadline) {
    throw new Error("The rooms weren't lit again, so the cabinet wasn't moved.");
  }
  await pause(NEXT_LOOK_MS);
  return untilLitAgain(home, deadline);
}
