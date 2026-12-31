import type { z } from "zod";

import { errorSchema } from "../../../services/catalog/src/contract.ts";
import { hasText } from "../../lib/has-text.ts";
import { findSetting } from "../env.ts";
import { CatalogError } from "./catalog-error.ts";

const LOCAL_SERVICE = "http://127.0.0.1:4100";
const TIMEOUT_MS = 5000;
const FILE_TIMEOUT_MS = 20_000;

export async function askCatalog<Answer>(path: string, schema: z.ZodType<Answer>, body?: object): Promise<Answer> {
  return whileReachable(async () => {
    const response = await send(path, body ? { method: "POST", body: JSON.stringify(body) } : {}, TIMEOUT_MS);
    const content: unknown = await response.json();
    if (!response.ok) {
      throw refusal(response.status, content);
    }
    const parsed = schema.safeParse(content);
    if (!parsed.success) {
      throw new CatalogError("The furniture catalog answered in a form this version of the app doesn't know.", null);
    }
    return parsed.data;
  });
}

export async function readCatalogFile(path: string): Promise<ArrayBuffer> {
  return whileReachable(async () => {
    const response = await send(path, {}, FILE_TIMEOUT_MS);
    if (!response.ok) {
      throw refusal(response.status, await response.json());
    }
    return response.arrayBuffer();
  });
}

async function send(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const token = findSetting("CATALOG_API_TOKEN");
  return fetch(new URL(path, findSetting("CATALOG_API_URL") ?? LOCAL_SERVICE), {
    ...init,
    headers: hasText(token) ? { authorization: `Bearer ${token}` } : {},
    signal: AbortSignal.timeout(timeoutMs),
  });
}

function refusal(status: number, content: unknown): CatalogError {
  const problem = errorSchema.safeParse(content);
  const reason = problem.success ? problem.data.error : `The furniture catalog answered ${status}`;
  return new CatalogError(reason, status);
}

async function whileReachable<Answer>(ask: () => Promise<Answer>): Promise<Answer> {
  try {
    return await ask();
  } catch (error) {
    if (error instanceof CatalogError) {
      throw error;
    }
    const reason = error instanceof Error ? error.message : String(error);
    throw new CatalogError(`The furniture catalog couldn't be reached: ${reason}`, null);
  }
}
