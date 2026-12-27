import { mkdtemp, readdir, readFile, rename, rm } from "node:fs/promises";
import path from "node:path";

import { DUMP_FILE, LIST_FILE, parseList } from "./backup-list.ts";
import type { BackupList } from "./backup-list.ts";

export type TakenDump = { list: BackupList; listContent: Uint8Array; dumpFile: string };

const TAKEN = "being-backed-up-";

export async function withDump<Result>(folder: string, work: (dump: TakenDump) => Promise<Result>): Promise<Result> {
  await removeLeftovers(folder);
  const taken = await mkdtemp(path.join(folder, TAKEN));
  try {
    return await work(await takeDump(folder, taken));
  } finally {
    await rm(taken, { recursive: true, force: true });
  }
}

async function takeDump(folder: string, taken: string): Promise<TakenDump> {
  const listFile = path.join(taken, LIST_FILE);
  const dumpFile = path.join(taken, DUMP_FILE);
  try {
    await rename(path.join(folder, LIST_FILE), listFile);
    await rename(path.join(folder, DUMP_FILE), dumpFile);
  } catch (error) {
    throw new Error("There's no new dump of the database to back up. Make one first.", { cause: error });
  }
  const listContent = await readFile(listFile);
  return { list: parseList(listContent), listContent, dumpFile };
}

async function removeLeftovers(folder: string): Promise<void> {
  const names = await readdir(folder);
  const leftovers = names.filter((name) => name.startsWith(TAKEN));
  await Promise.all(leftovers.map(async (name) => rm(path.join(folder, name), { recursive: true, force: true })));
}
