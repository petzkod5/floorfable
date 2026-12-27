import { giveUpAfter } from "../give-up-after.ts";
import { checkStorage } from "../storage.ts";
import { checkDatabase } from "./check-database.ts";
import { noteTrouble, noteWell } from "./note-trouble.ts";

type Health = {
  status: "ok" | "failing";
  database: "ok" | "failing";
  settings: "ok" | "failing" | "unknown";
  storage: "ok" | "away";
  worker: "ok" | "away" | "unknown";
};

const CHECKED_EVERY_MS = 10_000;
const STORAGE_PATIENCE_MS = 2000;
const NO_WORKER = new Error("No worker has been seen for a minute.");

let latest: { startedAt: number; health: Promise<Health> } | null = null;

export async function findHealth(): Promise<Health> {
  const now = performance.now();
  if (!latest || now - latest.startedAt >= CHECKED_EVERY_MS) {
    latest = { startedAt: now, health: check() };
  }
  return latest.health;
}

async function check(): Promise<Health> {
  const [found, storage] = await Promise.all([askDatabase(), askStorage()]);
  const isUsable = found.database === "ok" && found.settings === "ok";
  return { status: isUsable ? "ok" : "failing", ...found, storage };
}

async function askDatabase(): Promise<Pick<Health, "database" | "settings" | "worker">> {
  try {
    const { damagedSettings, isWorkerSeen } = await checkDatabase();
    noteWell("database");
    return {
      database: "ok",
      settings: isWell("settings", damagedSettings) ? "ok" : "failing",
      worker: isWell("worker", isWorkerSeen ? null : NO_WORKER) ? "ok" : "away",
    };
  } catch (error) {
    noteTrouble("database", error);
    return { database: "failing", settings: "unknown", worker: "unknown" };
  }
}

async function askStorage(): Promise<Health["storage"]> {
  try {
    await giveUpAfter(STORAGE_PATIENCE_MS, checkStorage(), () => new Error("It took too long to answer."));
    noteWell("storage");
    return "ok";
  } catch (error) {
    noteTrouble("storage", error);
    return "away";
  }
}

function isWell(part: "settings" | "worker", trouble: Error | null): boolean {
  if (trouble) {
    noteTrouble(part, trouble);
    return false;
  }
  noteWell(part);
  return true;
}
