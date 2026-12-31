import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { sql } from "kysely";
import { afterAll, beforeAll, beforeEach, vi } from "vitest";

import { backUp } from "../server/backup/back-up.ts";
import { makeKeys } from "../server/backup/encryption.ts";
import { currentDatabase } from "../server/current-database.ts";
import { requireSetting } from "../server/env.ts";
import { save } from "./fables.ts";
import type { Visitor } from "./people.ts";
import type { tempReaders } from "./readers.ts";
import { uploadDrawings } from "./readings.ts";
import { readPicture } from "./worker.ts";

type Storage = ReturnType<typeof tempReaders>["storage"];
type SavedHome = { fable: string; picture: string; key: string };

export const DUMP = Buffer.from("the address of a person".repeat(10_000));
const BACKUPS = "/test-backups/";

export function tempBackups(storage: Storage): Readonly<{ folder: string }> {
  const temp = { folder: "" };

  beforeAll(async () => {
    temp.folder = await mkdtemp(path.join(tmpdir(), "backup-test-"));
    vi.stubEnv("BACKUP_S3_ENDPOINT", requireSetting("S3_ENDPOINT"));
    vi.stubEnv("BACKUP_S3_BUCKET", "test-backups");
    vi.stubEnv("BACKUP_S3_ACCESS_KEY_ID", "test-key");
    vi.stubEnv("BACKUP_S3_SECRET_ACCESS_KEY", "test-secret");
  });

  beforeEach(async () => {
    storage.files.clear();
    await currentDatabase().deleteFrom("last_backup").execute();
    await useNewKeys();
  });

  afterAll(async () => rm(temp.folder, { recursive: true }));

  return temp;
}

export async function useNewKeys(): Promise<void> {
  const { publicKey, privateKey } = await makeKeys();
  vi.stubEnv("BACKUP_PUBLIC_KEY", publicKey);
  vi.stubEnv("BACKUP_PRIVATE_KEY", privateKey);
}

export function useClassicKeys(): void {
  vi.stubEnv("BACKUP_PUBLIC_KEY", "age1xmke5lzrjthkkl50g9txnmzqz0c8fs7zvg05v7mhdfsw6dfs5y7q6ep37n");
  vi.stubEnv("BACKUP_PRIVATE_KEY", "AGE-SECRET-KEY-1GUA3HU78MSNXT77PCD7JW86QNFKEQCRCMMAX4XNDC606PDGD5HDSJEEENQ");
}

export async function backUpNow(folder: string, age = "0"): Promise<void> {
  await dumpNow(folder, age);
  await backUp(folder);
}

export async function dumpNow(folder: string, age = "0"): Promise<void> {
  const {
    rows: [row],
  } = await sql<{ list: object }>`
    SELECT json_build_object('takenAt', now() - ${age}::interval, 'pictures', list -> 'pictures') AS list FROM backup_list
  `.execute(currentDatabase());
  await writeFile(path.join(folder, "floorfable.dump"), DUMP);
  await writeFile(path.join(folder, "pictures.json"), JSON.stringify(row?.list));
}

export function backedUp({ files }: Storage, kind: string): string[] {
  return [...files.keys()].filter((name) => name.startsWith(BACKUPS) && name.includes(kind));
}

export function fileOf({ files }: Storage, key: string): Buffer {
  return files.get(key) ?? Buffer.alloc(0);
}

export async function saveHome(person: Visitor, width: number): Promise<SavedHome> {
  const [upload = ""] = await uploadDrawings(person, width);
  const { picture } = await readPicture(person, upload);
  const fable = await save(person, { picture: { id: picture.id } });
  const database = currentDatabase();
  await database.deleteFrom("readings").execute();
  const { key } = await database
    .selectFrom("pictures")
    .select("key")
    .where("id", "=", picture.id)
    .executeTakeFirstOrThrow();
  return { fable, picture: picture.id, key };
}
