import type { Client } from "../database.ts";

const MODELS_LOCK = 4_100_002;

export async function lockModelsOf(client: Client, sourceId: string): Promise<void> {
  await client.query("SELECT pg_advisory_xact_lock($1, hashtext($2))", [MODELS_LOCK, sourceId]);
}

export function modelFolder(sourceId: string): string {
  return `models/${sourceId}/`;
}
